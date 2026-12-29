import { Request, Response } from "express";
import { AcceptRequestDTO } from "../../dtos/booking.dto";
import { StayRequestService } from "../../services/stay-request.service";
import { ApiResponseHelper } from "../../utils/apihelper.util";

const stayRequestService = new StayRequestService();

const fail = (res: Response, error: any) =>
    ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);

export class AdminBookingController {
    async list(_req: Request, res: Response) {
        try {
            return ApiResponseHelper.success(res, await stayRequestService.listForTeam(), "Bookings fetched successfully");
        } catch (error) {
            return fail(res, error);
        }
    }

    async getById(req: Request, res: Response) {
        try {
            return ApiResponseHelper.success(res, await stayRequestService.getForTeam(req.params.id), "Booking fetched successfully");
        } catch (error) {
            return fail(res, error);
        }
    }

    async accept(req: Request, res: Response) {
        try {
            const parsed = AcceptRequestDTO.safeParse(req.body);
            if (!parsed.success) return ApiResponseHelper.error(res, parsed.error.issues[0].message, 400);
            return ApiResponseHelper.success(res, await stayRequestService.accept(req.params.id, parsed.data), "Request accepted");
        } catch (error) {
            return fail(res, error);
        }
    }

    async decline(req: Request, res: Response) {
        try {
            return ApiResponseHelper.success(res, await stayRequestService.decline(req.params.id), "Request declined");
        } catch (error) {
            return fail(res, error);
        }
    }

    async refundSent(req: Request, res: Response) {
        try {
            const pidx = typeof req.body?.pidx === "string" ? req.body.pidx : undefined;
            return ApiResponseHelper.success(res, await stayRequestService.markRefundSent(req.params.id, pidx), "Refund marked as sent");
        } catch (error) {
            return fail(res, error);
        }
    }
}
