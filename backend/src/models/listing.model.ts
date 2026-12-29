import mongoose, { Schema, Document } from "mongoose";
import { StayRules } from "../utils/house-rules.util";

export const LISTING_STATES = ["draft", "sent", "changes", "approved"] as const;
export type ListingState = (typeof LISTING_STATES)[number];

/** Prices as the host fills them in. They become `price` and `pricing` of the villa. */
export interface ListingPrices {
    price?: number;
    weekendDays?: number[];
    weekendPrice?: number;
    guestsIncluded?: number;
    extraGuestPrice?: number;
}

/**
 * A villa that somebody wants on the site. It only becomes a villa when the
 * team approves it, so unfinished ones never mix with those guests can see.
 * Everything can be missing while it is a draft.
 */
export interface IListing extends Document {
    _id: mongoose.Types.ObjectId;
    ownerId: mongoose.Types.ObjectId;
    state: ListingState;
    sentAt?: Date;
    note?: string;                       // what the team wants changed
    villaId?: mongoose.Types.ObjectId;   // once it is approved
    name?: string;
    place?: string;
    area?: string;
    exactAddress?: string;
    description?: string;
    photos: string[];
    guests?: number;
    rooms?: number;
    beds?: number;
    baths?: number;
    amenities: string[];
    rules?: StayRules;
    otherRules: string[];
    checkIn?: string;
    checkOut?: string;
    prices?: ListingPrices;
    advancePercent?: number;
    refundDays?: number;
    hostName?: string;
    hostPhone?: string;
    createdAt: Date;
    updatedAt: Date;
}

const part = (fields: Record<string, unknown>) => ({ type: new Schema(fields as any, { _id: false }), default: undefined });

const ListingSchema = new Schema<IListing>(
    {
        ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
        state:   { type: String, enum: LISTING_STATES, default: "draft", index: true },
        sentAt:  { type: Date },
        note:    { type: String },
        villaId: { type: Schema.Types.ObjectId, ref: "Villa" },
        name:         { type: String },
        place:        { type: String },
        area:         { type: String },
        exactAddress: { type: String },
        description:  { type: String },
        photos:       { type: [String], default: [] },
        guests:       { type: Number },
        rooms:        { type: Number },
        beds:         { type: Number },
        baths:        { type: Number },
        amenities:    { type: [String], default: [] },
        rules:        part({ children: Boolean, pets: Boolean, smoking: Boolean, parties: Boolean }),
        otherRules:   { type: [String], default: [] },
        checkIn:      { type: String },
        checkOut:     { type: String },
        prices:       part({ price: Number, weekendDays: [Number], weekendPrice: Number, guestsIncluded: Number, extraGuestPrice: Number }),
        advancePercent: { type: Number },
        refundDays:     { type: Number },
        hostName:       { type: String },
        hostPhone:      { type: String },
    } as any,
    { timestamps: true }
);

export const ListingModel = mongoose.model<IListing>("Listing", ListingSchema);
