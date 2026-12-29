import { Request, Response } from "express";
import { z } from "zod";
import { CreateBookingDTO, StayRequestDTO } from "../dtos/booking.dto";
import { BookingService } from "../services/booking.service";
import { StayRequestService } from "../services/stay-request.service";
import { ApiResponseHelper } from "../utils/apihelper.util";

const bookingService = new BookingService();
const stayRequestService = new StayRequestService();

export class BookingController {
    async createBooking(req: Request, res: Response) {
        try {
            const parsed = CreateBookingDTO.safeParse(req.body);
            if (!parsed.success) {
                return ApiResponseHelper.error(res, z.prettifyError(parsed.error), 400);
            }
            const userId  = (req.user as any)._id.toString();
            const booking = await bookingService.createBooking(userId, parsed.data);
            return ApiResponseHelper.success(res, booking, "Booking created successfully", 201);
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }

    async sendRequest(req: Request, res: Response) {
        try {
            const parsed = StayRequestDTO.safeParse(req.body);
            if (!parsed.success) {
                return ApiResponseHelper.error(res, parsed.error.issues[0].message, 400);
            }
            const userId  = (req.user as any)._id.toString();
            const booking = await stayRequestService.send(userId, parsed.data);
            return ApiResponseHelper.success(res, booking, "Request sent", 201);
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }

    async getMyBookings(req: Request, res: Response) {
        try {
            const userId   = (req.user as any)._id.toString();
            const bookings = await bookingService.getUserBookings(userId);
            return ApiResponseHelper.success(res, bookings, "Bookings fetched successfully");
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }

    // NEW: single-booking fetch, used by the success page after payment.
    async getBookingById(req: Request, res: Response) {
        try {
            const userId  = (req.user as any)._id.toString();
            const booking = await bookingService.getBookingById(req.params.id, userId);
            return ApiResponseHelper.success(res, booking, "Booking fetched successfully");
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }

    // Older clients still call this. Only GET /payments/khalti/verify can mark a
    // booking paid, because it checks the payment with Khalti first.
    async payBooking(req: Request, res: Response) {
        return ApiResponseHelper.error(res, "Please pay for this booking with Khalti", 400);
    }

    async cancelBooking(req: Request, res: Response) {
        try {
            const userId  = (req.user as any)._id.toString();
            const booking = await bookingService.cancelBooking(req.params.id, userId);
            return ApiResponseHelper.success(res, booking, "Booking cancelled successfully");
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }
}