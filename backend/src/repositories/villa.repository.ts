import { VillaModel, IVilla } from "../models/villa.model";
import { VillaHost } from "../models/booking.model";
import { VillaType } from "../types/villa.type";
import { VillaPricing } from "../utils/pricing.util";
import mongoose from "mongoose";

export class VillaMongoRepository {
    async createVilla(data: Partial<VillaType> & { img: string; additionalImages: string[]; slug?: string }): Promise<IVilla> {
        return VillaModel.create(data);
    }

    async createFrom(data: Partial<IVilla>): Promise<IVilla> {
        return VillaModel.create(data);
    }

    async getVillaById(id: string): Promise<IVilla | null> {
        return VillaModel.findById(id);
    }

    async getActiveVillaBySlug(slug: string): Promise<IVilla | null> {
        return VillaModel.findOne({ slug, isActive: { $ne: false } });
    }

    async slugExists(slug: string): Promise<boolean> {
        return !!(await VillaModel.exists({ slug }));
    }

    async update(id: string, data: Partial<VillaType> & { img?: string; additionalImages?: string[] }): Promise<IVilla | null> {
        return VillaModel.findByIdAndUpdate(id, data, { new: true });
    }

    async delete(id: string): Promise<boolean> {
        const result = await VillaModel.findByIdAndDelete(id);
        return !!result;
    }

    async findActiveByNameAndLocation(name: string, location: string): Promise<IVilla[]> {
        return VillaModel.find({ name, location, isActive: { $ne: false } }).limit(2);
    }

    async getAllPaginated(page: number, limit: number, search?: string, activeOnly = false) {
        const filter = {
            ...(activeOnly && { isActive: { $ne: false } }),
            ...(search && {
                $or: [
                    { name: { $regex: search, $options: "i" } },
                    { location: { $regex: search, $options: "i" } },
                    { type: { $regex: search, $options: "i" } },
                ],
            }),
        };

        const total = await VillaModel.countDocuments(filter);
        const data = await VillaModel.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        return { data, total };
    }

    async getHost(id: string): Promise<VillaHost | undefined> {
        return (await VillaModel.findById(id).select("+host"))?.host;
    }

    /** What only guests who booked may know. */
    async getExactAddress(id: string): Promise<string | undefined> {
        return (await VillaModel.findById(id).select("exactAddress"))?.exactAddress;
    }

    async updateDetails(id: string, details: Partial<IVilla>): Promise<void> {
        await VillaModel.updateOne({ _id: id }, { $set: details });
    }

    // Owners. ownerId and host are left out of every other query, so that they never reach a visitor.

    async getWithOwner(id: string): Promise<IVilla | null> {
        return VillaModel.findById(id).select("+host +ownerId");
    }

    async findByOwner(ownerId: string): Promise<IVilla[]> {
        return VillaModel.find({ ownerId }).select("+host").sort({ name: 1 });
    }

    async findOwned(id: string, ownerId: string): Promise<IVilla | null> {
        return VillaModel.findOne({ _id: id, ownerId }).select("+host +exactAddress");
    }

    async ownsAny(ownerId: string): Promise<boolean> {
        return !!(await VillaModel.exists({ ownerId }));
    }

    async setOwner(id: string, ownerId: mongoose.Types.ObjectId, host: VillaHost): Promise<void> {
        await VillaModel.updateOne({ _id: id }, { $set: { ownerId, host } });
    }

    async clearOwner(filter: { _id: string } | { ownerId: string }): Promise<void> {
        await VillaModel.updateMany(filter, { $unset: { ownerId: "" } });
    }

    /** Ids of the villas whose host can log in and answer. */
    async findWithActiveOwner(): Promise<string[]> {
        const villas = await VillaModel.find({ ownerId: { $exists: true } })
            .select("ownerId")
            .populate<{ ownerId: { hostSince?: Date } | null }>("ownerId", "hostSince");
        return villas.filter((villa) => villa.ownerId?.hostSince).map((villa) => villa._id.toString());
    }

    async setUsualPrices(id: string, price: number, pricing: VillaPricing): Promise<void> {
        await VillaModel.updateOne({ _id: id }, { $set: { price, pricing } });
    }

    /** Gives nights a price of their own, or without one their usual price again. Past nights are cleared away. */
    async setNightPrices(id: string, nights: string[], price: number | undefined, today: string): Promise<void> {
        await VillaModel.updateOne(
            { _id: id },
            { $pull: { nightPrices: { $or: [{ night: { $in: nights } }, { night: { $lt: today } }] } } }
        );
        if (price === undefined) return;
        await VillaModel.updateOne({ _id: id }, { $push: { nightPrices: { $each: nights.map((night) => ({ night, price })) } } });
    }

    async setHost(id: string, host: VillaHost): Promise<void> {
        await VillaModel.updateOne({ _id: id }, { $set: { host } });
    }
}
