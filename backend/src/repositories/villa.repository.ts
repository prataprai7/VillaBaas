import { VillaModel, IVilla } from "../models/villa.model";
import { VillaHost } from "../models/booking.model";
import { VillaType } from "../types/villa.type";

export class VillaMongoRepository {
    async createVilla(data: Partial<VillaType> & { img: string; additionalImages: string[]; slug?: string }): Promise<IVilla> {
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

    async setHost(id: string, host: VillaHost): Promise<void> {
        await VillaModel.updateOne({ _id: id }, { $set: { host } });
    }
}
