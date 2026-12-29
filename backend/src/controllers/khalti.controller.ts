import { Request, Response } from "express";
import { PaymentService } from "../services/payment.service";
import { ApiResponseHelper } from "../utils/apihelper.util";

const paymentService = new PaymentService();

export class KhaltiController {
    /**
     * POST /api/v1/payments/khalti/initiate
     * body: { bookingId }
     * The booking must already exist (status "unpaid") — created via your
     * normal POST /bookings endpoint before this is ever called.
     * Asks for what is due now (the advance, the rest or the full price), worked
     * out from the booking in MongoDB, never a client value.
     */
    async initiate(req: Request, res: Response) {
        try {
            const userId = (req.user as any)._id.toString();
            const { bookingId } = req.body as { bookingId?: string };
            if (!bookingId) return ApiResponseHelper.error(res, "bookingId is required", 400);

            const user = req.user as any;
            const result = await paymentService.start(bookingId, userId, {
                name: `${user.firstName} ${user.lastName}`,
                email: user.email,
                // Khalti sandbox needs a 10-digit number; swap in a real profile field once you collect one.
                phone: user.phone || "9800000000",
            });

            return ApiResponseHelper.success(res, result, "Khalti payment initiated");
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }

    /**
     * GET /api/v1/payments/khalti/verify?pidx=...&bookingId=...
     * Called by the frontend after Khalti redirects the user back.
     * Confirms the real status AND amount with Khalti before marking paid.
     */
    async verify(req: Request, res: Response) {
        try {
            const userId = (req.user as any)._id.toString();
            const { pidx, bookingId } = req.query as { pidx?: string; bookingId?: string };

            if (!pidx || !bookingId) {
                return ApiResponseHelper.error(res, "pidx and bookingId are required", 400);
            }

            const result = await paymentService.check(bookingId, userId, pidx);
            return result.paid
                ? ApiResponseHelper.success(res, result.booking, "Payment verified and booking paid")
                : ApiResponseHelper.success(res, { status: result.status }, "Payment not completed");
        } catch (error: any) {
            return ApiResponseHelper.error(res, error.message || "Internal Server Error", error.status || 500);
        }
    }
}