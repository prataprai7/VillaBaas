import mongoose from "mongoose";
import { BookingModel } from "../models/booking.model";
import { IVillaPhoto, PHOTO_PATH, VillaPhotoModel } from "../models/villa-photo.model";

const EXTENSIONS: Record<IVillaPhoto["type"], string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const urlOf = ({ _id, type }: Pick<IVillaPhoto, "_id" | "type">) => `${PHOTO_PATH}/${_id}${EXTENSIONS[type]}`;

export class VillaPhotoMongoRepository {
    async add(subject: mongoose.Types.ObjectId, data: Buffer, type: IVillaPhoto["type"]): Promise<string> {
        return urlOf(await VillaPhotoModel.create({ subject, data, type }));
    }

    async find(id: string): Promise<IVillaPhoto | null> {
        return VillaPhotoModel.findById(id);
    }

    async count(subject: mongoose.Types.ObjectId): Promise<number> {
        return VillaPhotoModel.countDocuments({ subject });
    }

    async listUrls(subject: mongoose.Types.ObjectId): Promise<string[]> {
        return (await VillaPhotoModel.find({ subject }).select("type")).map(urlOf);
    }

    /** Photos go along when a listing becomes a villa. */
    async move(from: mongoose.Types.ObjectId, to: mongoose.Types.ObjectId): Promise<void> {
        await VillaPhotoModel.updateMany({ subject: from }, { $set: { subject: to } });
    }

    /**
     * Clears away photos that were taken off. Not those added after `before`,
     * which another tab may still be about to save, and not those that a
     * guest's booking shows.
     */
    async removeUnused(subject: mongoose.Types.ObjectId, used: string[], before = new Date()): Promise<void> {
        const photos = await VillaPhotoModel.find({ subject, createdAt: { $lt: before } }).select("type");
        const loose = photos.filter((photo) => !used.includes(urlOf(photo)));
        const booked = new Set(await BookingModel.distinct("image", { image: { $in: loose.map(urlOf) } }));
        await VillaPhotoModel.deleteMany({ _id: { $in: loose.filter((photo) => !booked.has(urlOf(photo))).map((photo) => photo._id) } });
    }
}
