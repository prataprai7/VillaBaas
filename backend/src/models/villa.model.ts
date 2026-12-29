import mongoose, { Schema, Document } from "mongoose";
import { VillaType } from "../types/villa.type";
import { NightPrice, VillaPricing } from "../utils/pricing.util";
import { VillaTerms } from "../utils/terms.util";
import { StayRules } from "../utils/house-rules.util";
import type { VillaHost } from "./booking.model";

// A score from another booking site, shown with the site's name.
export interface ExternalRating {
    score: number;
    outOf: number;
    source: string;
    reviews?: number;
}

export interface VillaPhoto {
    url: string;
    caption: string;
}

export interface IVilla extends VillaType, Document {
    _id: mongoose.Types.ObjectId;
    slug?: string;
    place?: string;
    area?: string;
    categories: string[];
    pricing?: VillaPricing;
    nightPrices: NightPrice[];
    terms?: VillaTerms;
    host?: VillaHost; // private: never part of a villa sent to visitors
    ownerId?: mongoose.Types.ObjectId; // the account that manages this villa, also private
    externalRating?: ExternalRating;
    photos: VillaPhoto[];
    beds?: number;
    stayRules?: StayRules;   // the answers behind some of houseRules, on villas a host filled in
    exactAddress?: string;   // private: guests get it once they have booked
    checkIn?: string;
    checkOut?: string;
    road?: string;
    parking?: string;
    notIncluded: string[];
    rating: number;
    reviews: number;
    img: string;
    additionalImages: string[];
    createdAt: Date;
    updatedAt: Date;
}

const VillaMongoSchema: Schema = new Schema<IVilla>(
    {
        name:              { type: String, required: true, trim: true },
        location:          { type: String, required: true, trim: true },
        address:           { type: String, required: true, trim: true },
        price:             { type: Number, required: true },
        rating:            { type: Number, default: 0 },
        reviews:           { type: Number, default: 0 },
        guests:            { type: Number, required: true },
        rooms:             { type: Number, required: true },
        baths:             { type: Number, required: true },
        tag:               { type: String, enum: ["popular", "new", "immediate"], default: "new" },
        type:              { type: String, required: true },
        img:               { type: String, required: true },
        additionalImages:  { type: [String], default: [] },
        amenities:         { type: [String], default: [] },
        breakfastIncluded: { type: Boolean, default: false },
        dinnerIncluded:    { type: Boolean, default: false },
        description:       { type: String, required: true },
        houseRules:        { type: [String], default: [] },
        isActive:          { type: Boolean, default: true },

        // Used by the VillaKhoj pages. All optional, because older villas and
        // villas added in the admin panel don't have them.
        slug:              { type: String, trim: true },
        place:             { type: String },              // key of the place page, e.g. "pokhara"
        area:              { type: String },              // e.g. "Methlang, Pokhara"
        categories:        { type: [String], default: [] },
        // Without this, `price` is the price of every night for any group.
        pricing: {
            type: new Schema(
                {
                    guestsFrom:      { type: Number, default: 1 },
                    guestsIncluded:  { type: Number, required: true },
                    days:            { type: [Number], default: undefined },
                    otherDaysPrice:  { type: Number },
                    extraGuestPrice: { type: Number },
                    approximate:     { type: Boolean, default: false },
                },
                { _id: false }
            ),
            default: undefined,
        },
        // Single nights the host gave another price. It takes the place of the usual one.
        nightPrices: {
            type: [new Schema({ night: String, price: Number }, { _id: false })],
            default: [],
        },
        // What the host asks for first and until when a guest can cancel for free.
        // What is missing here, the team fills in when it accepts a request.
        terms: {
            type: new Schema(
                {
                    advancePercent: { type: Number, min: 1, max: 100 },
                    advanceAmount:  { type: Number, min: 1 },
                    refundDays:     { type: Number, min: 0 },
                },
                { _id: false }
            ),
            default: undefined,
        },
        host: {
            type: new Schema({ name: String, phone: String }, { _id: false }),
            default: undefined,
            select: false,
        },
        ownerId: { type: Schema.Types.ObjectId, ref: "User", select: false, index: true },
        externalRating: {
            type: new Schema(
                { score: Number, outOf: Number, source: String, reviews: Number },
                { _id: false }
            ),
            default: undefined,
        },
        photos: {
            type: [new Schema({ url: String, caption: String }, { _id: false })],
            default: [],
        },
        beds:              { type: Number },
        stayRules: {
            type: new Schema({ children: Boolean, pets: Boolean, smoking: Boolean, parties: Boolean }, { _id: false }),
            default: undefined,
        },
        exactAddress:      { type: String, select: false },
        checkIn:           { type: String },              // 24-hour clock, e.g. "14:00"
        checkOut:          { type: String },
        road:              { type: String },
        parking:           { type: String },
        notIncluded:       { type: [String], default: [] },
    },
    { timestamps: true }
);

VillaMongoSchema.index({ slug: 1 }, { unique: true, sparse: true });

export const VillaModel = mongoose.model<IVilla>("Villa", VillaMongoSchema);