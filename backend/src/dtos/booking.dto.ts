import { z } from "zod";
import { ARRIVALS } from "../models/booking.model";

export const phoneNumber = z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,20}$/, "Enter a phone number with digits only")
    .refine((value) => value.replace(/\D/g, "").length >= 7, "Enter the full phone number");

// Only what the guest decides. Price, nights, villa details and status all come
// from the server, so anything else in the request is dropped.
export const CreateBookingDTO = z.object({
    villaId:       z.string().regex(/^[a-f\d]{24}$/i, "Invalid villa id").optional(),
    // Clients that predate villaId identify the villa by these two instead.
    villaName:     z.string().optional(),
    location:      z.string().optional(),
    checkIn:       z.coerce.date({ error: "Check-in date is required" }),
    checkOut:      z.coerce.date({ error: "Check-out date is required" }),
    guests:        z.coerce.number().int().positive("Guests must be at least 1"),
    paymentMethod: z.string().optional(),
});
export type CreateBookingDTO = z.infer<typeof CreateBookingDTO>;

export const StayRequestDTO = z.object({
    villaId:   z.string().regex(/^[a-f\d]{24}$/i, "Invalid villa id"),
    checkIn:   z.coerce.date({ error: "Check-in date is required" }),
    checkOut:  z.coerce.date({ error: "Check-out date is required" }),
    guests:    z.coerce.number().int().positive("Guests must be at least 1"),
    guestName: z.string().trim().min(2, "Enter your full name").max(100),
    phone:     phoneNumber,
    arrival:   z.enum(ARRIVALS),
    message:   z.string().trim().max(1000, "Keep your message under 1,000 characters").optional(),
});
export type StayRequestDTO = z.infer<typeof StayRequestDTO>;

export const AcceptRequestDTO = z.object({
    hostName:   z.string().trim().min(2, "Enter the host's name").max(100),
    hostPhone:  phoneNumber,
    // Only used when the villa doesn't say.
    advance:    z.coerce.number().int().positive().optional(),
    refundDays: z.coerce.number().int().min(0).max(365).optional(),
});
export type AcceptRequestDTO = z.infer<typeof AcceptRequestDTO>;
