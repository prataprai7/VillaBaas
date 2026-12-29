import { UserMongoRepository } from "../repositories/user.repository";
import { ListingMongoRepository } from "../repositories/listing.repository";
import { VillaPhotoMongoRepository } from "../repositories/villa-photo.repository";
import { VillaMongoRepository } from "../repositories/villa.repository";
import { RegisterUserDTO, LoginUserDTO, UpdateUserDTO, CreateUserDTOAdmin } from "../dtos/user.dto";
import { IUser } from "../models/user.model";
import { HttpException } from "../exceptions/http-exception";
import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";
import { SECRET_KEY } from "../configs/constant";
import crypto from "crypto";
import { sendPasswordResetEmail } from "./email.service";

const userRepository = new UserMongoRepository();
const villaRepository = new VillaMongoRepository();
const listingRepository = new ListingMongoRepository();
const photoRepository = new VillaPhotoMongoRepository();

export class UserService {
    async registerUser(userData: RegisterUserDTO): Promise<IUser> {
        const existingEmail = await userRepository.getUserByEmail(userData.email);
        if (existingEmail) throw new HttpException(400, "An account with this email already exists");

        const hashedPassword = await bcryptjs.hash(userData.password, 10);
        userData.password = hashedPassword;
        return userRepository.createUser(userData);
    }

    async createUser(userData: CreateUserDTOAdmin): Promise<IUser> {
        const existingEmail = await userRepository.getUserByEmail(userData.email);
        if (existingEmail) throw new HttpException(400, "Email already exists");

        if (userData.username) {
            const existingUsername = await userRepository.getUserByUsername(userData.username);
            if (existingUsername) throw new HttpException(400, "Username already exists");
        }

        const hashedPassword = await bcryptjs.hash(userData.password, 10);
        userData.password = hashedPassword;
        return userRepository.createUser(userData);
    }

    async loginUser(loginData: LoginUserDTO): Promise<{ user: IUser; token: string }> {
        const user = await userRepository.getUserByEmail(loginData.email);
        if (!user) throw new HttpException(400, "Invalid email or password");

        const isPasswordValid = await bcryptjs.compare(loginData.password, user.password);
        if (!isPasswordValid) throw new HttpException(400, "Invalid email or password");

        const token = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            SECRET_KEY,
            { expiresIn: "30d" }
        );
        return { user, token };
    }

    async updateUser(id: string, userData: UpdateUserDTO): Promise<IUser> {
        const existingUser = await userRepository.getUserById(id);
        if (!existingUser) throw new HttpException(404, "User not found");

        if (userData.email && userData.email !== existingUser.email) {
            const emailTaken = await userRepository.getUserByEmail(userData.email);
            if (emailTaken) throw new HttpException(400, "This email is already in use");
            await this.forgetEmailProof(existingUser);
        }

        if (userData.username && userData.username !== existingUser.username) {
            const usernameTaken = await userRepository.getUserByUsername(userData.username);
            if (usernameTaken) throw new HttpException(400, "Username already exists");
        }

        if (userData.password) {
            userData.password = await bcryptjs.hash(userData.password, 10);
        }

        const updatedUser = await userRepository.update(id, userData);
        if (!updatedUser) throw new HttpException(500, "Failed to update user");
        return updatedUser;
    }

    // A link sent to the old email says nothing about the new one, and a villa
    // that is waiting for its host was linked to the old one.
    private async forgetEmailProof(user: IUser): Promise<void> {
        const id = user._id.toString();
        await userRepository.clearResetToken(id);
        if (!user.hostSince) await villaRepository.clearOwner({ ownerId: id });
    }

    async deleteUser(id: string): Promise<boolean> {
        const existingUser = await userRepository.getUserById(id);
        if (!existingUser) throw new HttpException(404, "User not found");

        const deleted = await userRepository.delete(id);
        if (!deleted) throw new HttpException(500, "Failed to delete user");
        await villaRepository.clearOwner({ ownerId: id });
        for (const listing of await listingRepository.removeOf(id)) await photoRepository.removeUnused(listing._id, []);
        return deleted;
    }

    /** The user as the website and the app get it. `isHost` opens the host pages. */
    async withHosting(user: IUser) {
        const id = user._id.toString();
        // Somebody who is still adding their first villa needs those pages too.
        const isHost = (Boolean(user.hostSince) && (await villaRepository.ownsAny(id))) || (await listingRepository.hasOpen(id));
        return { ...user.toJSON(), isHost };
    }

    async getUserById(id: string): Promise<IUser | null> {
        const user = await userRepository.getUserById(id);
        if (!user) throw new HttpException(404, "User not found");
        return user;
    }

    async getAllUserPaginated(page?: string, limit?: string, search?: string) {
        const currentPage  = page  && parseInt(page)  > 0 ? parseInt(page)  : 1;
        const currentLimit = limit && parseInt(limit) > 0 ? parseInt(limit) : 10;
        const currentSearch = search && search.trim() !== "" ? search : undefined;

        const { data, total } = await userRepository.getAllPaginated(currentPage, currentLimit, currentSearch);
        const totalPages = Math.ceil(total / currentLimit);

        return {
            data,
            pagination: { page: currentPage, limit: currentLimit, total, totalPages },
        };
    }

    async forgotPassword(email: string): Promise<void> {
        const user = await userRepository.getUserByEmail(email);
        // Deliberately don't reveal whether the email exists: always resolve
        // the same way so this endpoint can't be used to enumerate accounts.
        if (!user) return;

        const rawToken = crypto.randomBytes(32).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

        await userRepository.update(user._id.toString(), {
            resetPasswordToken: hashedToken,
            resetPasswordExpires: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
        } as Partial<IUser>);

        // Not awaited, and a failure is only logged: an error or a slower
        // answer would tell a stranger that this email has an account.
        void this.mailResetLink(user, `/reset-password/${rawToken}`);
    }

    private async mailResetLink(user: IUser, path: string): Promise<void> {
        try {
            await sendPasswordResetEmail(user.email, user.firstName, path);
        } catch (error) {
            console.error(`Failed to send a password reset email to user ${user._id}:`, error);
        }
    }

    async resetPassword(rawToken: string, newPassword: string): Promise<void> {
        const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
        const user = await userRepository.findByResetToken(hashedToken);
        if (!user) throw new HttpException(400, "This reset link is invalid or has expired");

        const hashedPassword = await bcryptjs.hash(newPassword, 10);
        const id = user._id.toString();
        await userRepository.resetPasswordAndClearToken(id, hashedPassword, user.email);
        // A host's account opens once we know that its email is really theirs.
        if (!user.hostSince && (await villaRepository.ownsAny(id))) await userRepository.setHostSince(id, new Date());
    }
}
