import mongoose from "mongoose";
import { FullListingDTO, ListingDraftDTO } from "../dtos/villa-details.dto";
import { HttpException } from "../exceptions/http-exception";
import { IListing } from "../models/listing.model";
import { IUser } from "../models/user.model";
import { ListingMongoRepository } from "../repositories/listing.repository";
import { UserMongoRepository } from "../repositories/user.repository";
import { VillaMongoRepository } from "../repositories/villa.repository";
import { ruleLines } from "../utils/house-rules.util";
import { describePlace } from "../utils/places.util";
import { usualPricing } from "../utils/pricing.util";
import * as mail from "./email.service";
import { VillaPhotoService } from "./villa-photo.service";
import { VillaService } from "./villa.service";

const MOST_OPEN = 3;
const FIELDS = Object.keys(ListingDraftDTO.shape);

const listingRepository = new ListingMongoRepository();
const userRepository = new UserMongoRepository();
const villaRepository = new VillaMongoRepository();
const photoService = new VillaPhotoService();
const villaService = new VillaService();

const view = (listing: IListing) => {
    const { ownerId, __v, villaId, ...rest } = listing.toObject();
    return rest;
};

/** Villas on their way to the site: a host fills one in and sends it, and the team decides. */
export class ListingService {
    // For hosts. Somebody else's listing looks the same as one that doesn't exist.

    async list(ownerId: string) {
        return (await listingRepository.findOpen(ownerId)).map(view);
    }

    async create(ownerId: string) {
        if ((await listingRepository.findOpen(ownerId)).length >= MOST_OPEN)
            throw new HttpException(409, `You can add ${MOST_OPEN} villas at a time. Finish one first`);
        return view(await listingRepository.create(new mongoose.Types.ObjectId(ownerId)));
    }

    async save(ownerId: string, id: string, data: ListingDraftDTO): Promise<void> {
        const listing = await this.findOwned(ownerId, id);
        const photos = data.photos ?? [];
        await photoService.check(listing._id, photos);
        const saved = await listingRepository.save(id, ownerId, { ...data, photos }, FIELDS);
        if (!saved) throw new HttpException(409, "We're checking this villa now, so it can't be changed");
        await photoService.tidy(listing._id, photos);
    }

    async addPhoto(ownerId: string, id: string, data?: Buffer) {
        const listing = await this.findOwned(ownerId, id);
        if (listing.state === "sent") throw new HttpException(409, "We're checking this villa now, so it can't be changed");
        return photoService.add(listing._id, data);
    }

    async send(ownerId: string, id: string): Promise<void> {
        const listing = await this.findOwned(ownerId, id);
        const full = this.readFull(listing);
        const sent = await listingRepository.move(id, ["draft", "changes"], "sent", { sentAt: new Date() }, { updatedAt: listing.updatedAt });
        if (!sent) throw new HttpException(409, "This villa changed just now. Please look at it again");
        const { area } = describePlace(full.place, full.area);
        await mail
            .sendTeamListingEmail(full.name, area, { name: full.hostName, phone: full.hostPhone })
            .catch((error) => console.error("Failed to email the team:", error));
    }

    /** Back to the host, to change something before the team has decided. */
    async takeBack(ownerId: string, id: string): Promise<void> {
        await this.findOwned(ownerId, id);
        if (!(await listingRepository.move(id, ["sent"], "draft")))
            throw new HttpException(409, "This villa changed just now. Please look at it again");
    }

    async remove(ownerId: string, id: string): Promise<void> {
        await this.findOwned(ownerId, id);
        const removed = await listingRepository.remove(id, ownerId);
        if (!removed) throw new HttpException(409, "We're checking this villa now, so it can't be changed");
        await photoService.removeAll(removed._id);
    }

    // For the team

    async listSent() {
        return (await listingRepository.findSent()).map((listing) => {
            const owner = listing.ownerId as unknown as IUser | null;
            return {
                ...view(listing),
                where: describePlace(listing.place ?? "", listing.area).area,
                houseRules: ruleLines(listing.rules, listing.otherRules),
                account: owner && { name: `${owner.firstName} ${owner.lastName}`, email: owner.email },
            };
        });
    }

    /** Puts the villa on the site, and opens the host pages for whoever sent it. */
    async approve(id: string, sentAt: Date): Promise<{ villaId: string; emailSent: boolean }> {
        const listing = await this.findSent(id);
        const owner = await userRepository.getUserById(listing.ownerId.toString());
        if (!owner) throw new HttpException(404, "The host's account no longer exists");
        const full = this.readFull(listing);
        const approved = await listingRepository.move(id, ["sent"], "approved", {}, { sentAt });
        if (!approved) throw new HttpException(409, "The host changed this villa just now. Please look at it again");

        let villaId: mongoose.Types.ObjectId;
        try {
            const villa = await villaRepository.createFrom({
                ...(await this.toVilla(full)),
                ownerId: listing.ownerId,
            });
            villaId = villa._id;
        } catch (error) {
            await listingRepository.move(id, ["approved"], "sent");
            throw error;
        }
        await photoService.move(listing._id, villaId);
        await listingRepository.move(id, ["approved"], "approved", { villaId });
        if (!owner.hostSince) await userRepository.setHostSince(owner._id.toString(), new Date());

        return { villaId: villaId.toString(), emailSent: await this.try(() => mail.sendListingApprovedEmail(owner.email, full.hostName, full.name)) };
    }

    async askForChanges(id: string, sentAt: Date, note: string): Promise<{ emailSent: boolean }> {
        const listing = await this.findSent(id);
        if (!(await listingRepository.move(id, ["sent"], "changes", { note }, { sentAt })))
            throw new HttpException(409, "The host changed this villa just now. Please look at it again");
        const owner = await userRepository.getUserById(listing.ownerId.toString());
        const { hostName, name } = listing;
        return { emailSent: !!owner && (await this.try(() => mail.sendListingChangesEmail(owner.email, hostName!, name!, note, id))) };
    }

    private async toVilla(full: FullListingDTO) {
        const { photos, prices, place, area, rules, otherRules, hostName, hostPhone, advancePercent, refundDays, ...rest } = full;
        const { price, pricing } = usualPricing(prices, rest.guests);
        return {
            ...rest,
            ...describePlace(place, area),
            slug: await villaService.freeSlug(rest.name),
            type: "Villa",
            tag: "new" as const,
            isActive: true,
            photos: photos.map((url) => ({ url, caption: "" })),
            img: photos[0],
            additionalImages: photos.slice(1),
            price,
            pricing,
            stayRules: rules,
            houseRules: ruleLines(rules, otherRules),
            terms: { advancePercent, refundDays },
            host: { name: hostName, phone: hostPhone },
        };
    }

    private readFull(listing: IListing): FullListingDTO {
        const parsed = FullListingDTO.safeParse(listing.toObject());
        if (!parsed.success) throw new HttpException(400, parsed.error.issues[0].message);
        return parsed.data;
    }

    private async findOwned(ownerId: string, id: string): Promise<IListing> {
        const listing = mongoose.isValidObjectId(id) ? await listingRepository.findOwned(id, ownerId) : null;
        if (!listing) throw new HttpException(404, "Villa not found");
        return listing;
    }

    private async findSent(id: string): Promise<IListing> {
        const listing = mongoose.isValidObjectId(id) ? await listingRepository.findById(id) : null;
        if (listing?.state !== "sent") throw new HttpException(404, "This villa is no longer waiting for you");
        return listing;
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
