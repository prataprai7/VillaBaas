import { z } from "zod";
import { BLOCK_REASONS } from "../models/booked-night.model";
import { DECLINE_REASONS } from "../models/booking.model";
import { parseIsoDay } from "../utils/date.util";
import { phoneNumber } from "./booking.dto";

const LOWEST = 1000;
const HIGHEST = 1_000_000;
export const nightPrice = z.coerce
    .number({ error: "Enter a price" })
    .int("Enter a price without paisa")
    .min(LOWEST, "Enter a price of NPR 1,000 or more")
    .max(HIGHEST, "Enter a price below NPR 1,000,000");

/** What the team fills in to let a host log in. */
export const LinkHostDTO = z.object({
    name:  z.string().trim().max(100).regex(/\S\s+\S/, "Enter the host's first and last name"),
    email: z.string().trim().toLowerCase().email("Enter the host's email"),
    phone: phoneNumber,
});
export type LinkHostDTO = z.infer<typeof LinkHostDTO>;

/** Only needed for what the villa doesn't say. */
export const HostAcceptDTO = z.object({
    advance:    z.coerce.number().int().positive().optional(),
    refundDays: z.coerce.number().int().min(0).max(365).optional(),
});
export type HostAcceptDTO = z.infer<typeof HostAcceptDTO>;

export const HostDeclineDTO = z.object({
    reason: z.enum(DECLINE_REASONS, { error: "Choose a reason" }),
});

const nights = z
    .array(z.string().refine((night) => parseIsoDay(night) !== null, "A night must be a date like 2027-01-08"))
    .min(1, "Choose a night first")
    .max(366, "Choose at most a year")
    .transform((list) => [...new Set(list)].sort());

export const HostNightsDTO = z.discriminatedUnion("open", [
    z.object({ open: z.literal(false), nights, reason: z.enum(BLOCK_REASONS) }),
    // No price leaves the prices as they are. "usual" takes away a price of their own.
    z.object({ open: z.literal(true), nights, price: z.union([z.literal("usual"), nightPrice]).optional() }),
]);
export type HostNightsDTO = z.infer<typeof HostNightsDTO>;

export const HostPricesDTO = z
    .object({
        price:           nightPrice,
        weekendDays:     z.array(z.number().int().min(0).max(6)).max(6, "Leave at least one usual night"),
        weekendPrice:    nightPrice.optional(),
        guestsIncluded:  z.coerce.number().int().positive(),
        extraGuestPrice: z.coerce.number().int().min(1).max(HIGHEST).optional(),
    })
    .refine((data) => data.weekendDays.length === 0 || data.weekendPrice, {
        message: "Enter a price for the weekend nights",
        path: ["weekendPrice"],
    });
export type HostPricesDTO = z.infer<typeof HostPricesDTO>;
