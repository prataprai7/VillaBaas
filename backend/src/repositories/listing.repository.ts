import mongoose from "mongoose";
import { IListing, ListingModel, ListingState } from "../models/listing.model";
import { ListingDraftDTO } from "../dtos/villa-details.dto";

const OPEN: ListingState[] = ["draft", "sent", "changes"];
const EDITABLE: ListingState[] = ["draft", "changes"];

export class ListingMongoRepository {
    async create(ownerId: mongoose.Types.ObjectId): Promise<IListing> {
        return ListingModel.create({ ownerId });
    }

    async findOpen(ownerId: string): Promise<IListing[]> {
        return ListingModel.find({ ownerId, state: { $in: OPEN } }).sort({ createdAt: 1 });
    }

    async hasOpen(ownerId: string): Promise<boolean> {
        return !!(await ListingModel.exists({ ownerId, state: { $in: OPEN } }));
    }

    async findOwned(id: string, ownerId: string): Promise<IListing | null> {
        return ListingModel.findOne({ _id: id, ownerId, state: { $in: OPEN } });
    }

    async findById(id: string): Promise<IListing | null> {
        return ListingModel.findById(id);
    }

    /** Fields that aren't in `data` are emptied. Null when the team has it, or it isn't theirs. */
    async save(id: string, ownerId: string, data: ListingDraftDTO, fields: string[]): Promise<IListing | null> {
        const missing = fields.filter((field) => data[field as keyof ListingDraftDTO] === undefined);
        return ListingModel.findOneAndUpdate(
            { _id: id, ownerId, state: { $in: EDITABLE } },
            { $set: data, ...(missing.length > 0 && { $unset: Object.fromEntries(missing.map((field) => [field, ""])) }) },
            { new: true }
        );
    }

    /**
     * Moves a listing on, but only from one of the states in `from`. So two
     * people can't both decide about it. `seen` says
     * which version the caller looked at.
     */
    async move(id: string, from: ListingState[], to: ListingState, set: Partial<IListing> = {}, seen: { updatedAt?: Date; sentAt?: Date } = {}): Promise<IListing | null> {
        return ListingModel.findOneAndUpdate(
            { _id: id, state: { $in: from }, ...seen },
            { $set: { ...set, state: to } },
            { new: true }
        );
    }

    async remove(id: string, ownerId: string): Promise<IListing | null> {
        return ListingModel.findOneAndDelete({ _id: id, ownerId, state: { $in: EDITABLE } });
    }

    async removeOf(ownerId: string): Promise<IListing[]> {
        const open = await this.findOpen(ownerId);
        await ListingModel.deleteMany({ _id: { $in: open.map((listing) => listing._id) } });
        return open;
    }

    /** What waits for the team. The oldest is on top. */
    async findSent(): Promise<IListing[]> {
        return ListingModel.find({ state: "sent" }).sort({ sentAt: 1 }).populate("ownerId", "firstName lastName email");
    }
}
