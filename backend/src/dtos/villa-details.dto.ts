import { z } from "zod";
import { PLACE_KEYS } from "../utils/places.util";
import { phoneNumber } from "./booking.dto";
import { HostPricesDTO, nightPrice } from "./host.dto";

export const MIN_PHOTOS = 5;
export const MAX_PHOTOS = 20;
export const MAX_DESCRIPTION = 400;

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`);
const lines = (max: number, length: number) =>
    z.array(text(length)).max(max, "That list is too long").transform((all) => [...new Set(all.filter(Boolean))]);
const count = (max: number) => z.number().int().min(1).max(max);
const hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time");

const about = {
    photos:       z.array(z.string().max(500)).max(MAX_PHOTOS, `Choose at most ${MAX_PHOTOS} photos`),
    description:  text(MAX_DESCRIPTION),
    exactAddress: text(200),
    guests:       count(60),
    rooms:        count(40),
    beds:         count(100),
    baths:        count(40),
    amenities:    lines(60, 120),
    rules:        z.object({ children: z.boolean(), pets: z.boolean(), smoking: z.boolean(), parties: z.boolean() }),
    otherRules:   lines(15, 160),
    checkIn:      hour,
    checkOut:     hour,
    hostName:     text(100),
};

/** A villa somebody is still filling in: anything can be missing. */
export const ListingDraftDTO = z
    .object({
        ...about,
        name:           text(80),
        place:          z.enum(PLACE_KEYS),
        area:           text(80),
        prices:         z.object({
            price:           nightPrice,
            weekendDays:     z.array(z.number().int().min(0).max(6)).max(6),
            weekendPrice:    nightPrice,
            guestsIncluded:  z.number().int().positive(),
            extraGuestPrice: z.number().int().min(1).max(1_000_000),
        }).partial(),
        advancePercent: z.number().int().min(1).max(100),
        refundDays:     z.number().int().min(0).max(365),
        hostPhone:      text(20),
    })
    .partial();
export type ListingDraftDTO = z.infer<typeof ListingDraftDTO>;

/** The same, once the team should look at it. */
export const FullListingDTO = z
    .object({
        ...about,
        name:           text(80).min(2, "Enter the name of the villa"),
        place:          z.enum(PLACE_KEYS, { error: "Choose a place" }),
        area:           text(80).default(""),
        exactAddress:   text(200).min(5, "Enter the exact address"),
        description:    text(MAX_DESCRIPTION).min(20, "Say what it is like to stay there"),
        photos:         z.array(z.string()).min(MIN_PHOTOS, `Add at least ${MIN_PHOTOS} photos`).max(MAX_PHOTOS),
        amenities:      lines(60, 120).refine((all) => all.length > 0, "Choose what is there"),
        prices:         HostPricesDTO,
        advancePercent: z.number().int().min(1).max(100),
        refundDays:     z.number().int().min(0).max(365),
        hostName:       text(100).min(2, "Enter your name"),
        hostPhone:      phoneNumber,
    })
    .refine((data) => data.place !== "other" || data.area.length > 1, { message: "Enter the area", path: ["area"] })
    .refine((data) => data.prices.guestsIncluded <= data.guests, { message: "The price is for more guests than fit", path: ["prices"] });
export type FullListingDTO = z.infer<typeof FullListingDTO>;

/**
 * What hosts change on a villa that guests can see. Not its name or place: the
 * team checked those, and older bookings find their villa by them.
 */
export const VillaDetailsDTO = z.object({
    ...about,
    photos:       about.photos.min(1, "Keep at least one photo"),
    description:  z.string().trim().min(20, "Say what it is like to stay there").max(MAX_DESCRIPTION),
    beds:         about.beds.optional(),
    rules:        about.rules.optional(),
    checkIn:      hour.optional(),
    checkOut:     hour.optional(),
    terms: z.object({
        advancePercent: z.number().int().min(1).max(100).optional(),
        advanceAmount:  z.number().int().positive().optional(),
        refundDays:     z.number().int().min(0).max(365).optional(),
    }),
    hostName:     text(100).min(2, "Enter your name"),
    hostPhone:    phoneNumber,
});
export type VillaDetailsDTO = z.infer<typeof VillaDetailsDTO>;

export const ListingNoteDTO = z.object({
    note: z.string().trim().min(5, "Write what the host should change").max(1000, "Keep it under 1,000 characters"),
});
