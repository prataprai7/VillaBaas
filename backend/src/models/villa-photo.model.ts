import crypto from "crypto";
import mongoose, { Schema } from "mongoose";

/** Web address of a photo that is kept in the database. */
export const PHOTO_PATH = "/villa-photos";

/**
 * A photo a host added. It is kept in the database, because the live server's
 * own disk is emptied with every deploy. `subject` is the listing or the villa
 * it belongs to.
 */
export interface IVillaPhoto {
    _id: string; // random, so that photos of a villa nobody can see yet can't be guessed
    subject: mongoose.Types.ObjectId;
    data: Buffer;
    type: "image/jpeg" | "image/png" | "image/webp";
    createdAt: Date;
}

const VillaPhotoSchema = new Schema<IVillaPhoto>(
    {
        _id:     { type: String, default: () => crypto.randomUUID() },
        subject: { type: Schema.Types.ObjectId, required: true, index: true },
        data:    { type: Buffer, required: true },
        type:    { type: String, enum: ["image/jpeg", "image/png", "image/webp"], required: true },
    },
    { timestamps: { createdAt: true, updatedAt: false } }
);

export const VillaPhotoModel = mongoose.model<IVillaPhoto>("VillaPhoto", VillaPhotoSchema);
