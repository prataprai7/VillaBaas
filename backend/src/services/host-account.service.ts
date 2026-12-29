import bcryptjs from "bcryptjs";
import crypto from "crypto";
import { LinkHostDTO } from "../dtos/host.dto";
import { HttpException } from "../exceptions/http-exception";
import { IUser } from "../models/user.model";
import { IVilla } from "../models/villa.model";
import { UserMongoRepository } from "../repositories/user.repository";
import { VillaMongoRepository } from "../repositories/villa.repository";
import * as mail from "./email.service";

const INVITE_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const userRepository = new UserMongoRepository();
const villaRepository = new VillaMongoRepository();

export interface VillaHostView {
    name: string;
    email: string;
    phone: string;
    /** False until the host opened the link we sent and chose a password. */
    active: boolean;
}

/**
 * Which account manages a villa. Only the team decides that. There is no "host"
 * role: a host is an account with villas, and can book as a guest too.
 */
export class HostAccountService {
    async get(villaId: string): Promise<VillaHostView | null> {
        const villa = await this.find(villaId);
        const owner = villa.ownerId && (await userRepository.getUserById(villa.ownerId.toString()));
        return owner ? this.view(villa, owner) : null;
    }

    /**
     * Links a villa to the account with this email, and makes the account when
     * there is none. Anyone can sign up with an email that isn't theirs, so an
     * account only becomes a host once somebody opened a link sent to its email.
     * The answer holds that link too, for when the email doesn't arrive.
     */
    async link(villaId: string, data: LinkHostDTO) {
        const villa = await this.find(villaId);
        const owner = (await userRepository.getUserByEmail(data.email)) ?? (await this.createAccount(data));
        const ownerId = owner._id.toString();
        const host = { name: data.name, phone: data.phone };
        const confirmed = owner.confirmedEmail === owner.email;

        // Closed before the villa is linked, so that nobody gets in too early.
        await userRepository.setHostSince(ownerId, confirmed ? owner.hostSince ?? new Date() : null);
        await villaRepository.setOwner(villaId, owner._id, host);

        const linked = { ...host, email: owner.email, active: confirmed };
        if (confirmed) {
            const emailSent = await this.try(() => mail.sendHostVillaAddedEmail(owner.email, data.name, villa.name));
            return { host: linked, emailSent };
        }
        const path = await this.newInvite(ownerId);
        const emailSent = await this.try(() => mail.sendHostInviteEmail(owner.email, data.name, villa.name, path));
        return { host: linked, emailSent, invitePath: path };
    }

    async unlink(villaId: string): Promise<void> {
        await this.find(villaId);
        await villaRepository.clearOwner({ _id: villaId });
    }

    private async find(villaId: string): Promise<IVilla> {
        const villa = /^[a-f\d]{24}$/i.test(villaId) ? await villaRepository.getWithOwner(villaId) : null;
        if (!villa) throw new HttpException(404, "Villa not found");
        return villa;
    }

    private view(villa: IVilla, owner: IUser): VillaHostView {
        return {
            name: villa.host?.name ?? `${owner.firstName} ${owner.lastName}`,
            phone: villa.host?.phone ?? "",
            email: owner.email,
            active: Boolean(owner.hostSince),
        };
    }

    /** Nobody knows the first password. The host chooses one with the link. */
    private async createAccount({ name, email }: LinkHostDTO): Promise<IUser> {
        const words = name.split(/\s+/);
        return userRepository.createUser({
            firstName: words.slice(0, -1).join(" "),
            lastName: words[words.length - 1],
            email,
            password: await bcryptjs.hash(crypto.randomBytes(32).toString("hex"), 10),
        });
    }

    /** The same kind of link as for a forgotten password, but it lasts longer. */
    private async newInvite(userId: string): Promise<string> {
        const token = crypto.randomBytes(32).toString("hex");
        await userRepository.update(userId, {
            resetPasswordToken: crypto.createHash("sha256").update(token).digest("hex"),
            resetPasswordExpires: new Date(Date.now() + INVITE_DAYS * DAY_MS),
        });
        return `/reset-password/${token}?for=host`;
    }

    private async try(send: () => Promise<void>): Promise<boolean> {
        try {
            await send();
            return true;
        } catch (error) {
            console.error("Failed to email a host:", error);
            return false;
        }
    }
}
