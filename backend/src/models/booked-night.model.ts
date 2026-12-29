import mongoose, { Schema, Document } from "mongoose";

// One document per villa per taken night. The unique index is what makes a
// double booking impossible, even when two requests arrive at the same moment.
export interface IBookedNight extends Document {
    villaId: mongoose.Types.ObjectId;
    night: Date;
    bookingId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    // Set while a guest is paying; null once the night is firmly booked.
    expiresAt: Date | null;
}

const BookedNightSchema: Schema = new Schema<IBookedNight>({
    villaId:   { type: Schema.Types.ObjectId, ref: "Villa", required: true },
    night:     { type: Date, required: true },
    bookingId: { type: Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
    userId:    { type: Schema.Types.ObjectId, ref: "User", required: true },
    expiresAt: { type: Date, default: null },
});

BookedNightSchema.index({ villaId: 1, night: 1 }, { unique: true });

export const BookedNightModel = mongoose.model<IBookedNight>("BookedNight", BookedNightSchema);
