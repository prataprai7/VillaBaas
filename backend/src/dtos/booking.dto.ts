import { z } from "zod";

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
