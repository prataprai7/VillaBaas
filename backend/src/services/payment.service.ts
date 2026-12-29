import { IBooking } from "../models/booking.model";
import { HttpException } from "../exceptions/http-exception";
import { BookingMongoRepository } from "../repositories/booking.repository";
import { BookingView } from "../utils/booking-view.util";
import { BookingService } from "./booking.service";
import { initiateKhaltiPayment, KhaltiCustomerInfo, lookupKhaltiPayment } from "./khalti.service";

const HOUR_MS = 60 * 60 * 1000;
const FAILED = ["Expired", "User canceled", "Refunded", "Partially Refunded", "Failed"];

const bookingRepository = new BookingMongoRepository();
const bookingService = new BookingService();

/** Khalti fills this in on its page, and only takes Nepali mobile numbers. */
function nepaliMobile(phone = ""): string | undefined {
    const digits = phone.replace(/\D/g, "").replace(/^977/, "");
    return /^9[678]\d{8}$/.test(digits) ? digits : undefined;
}

export type PaymentCheck = { paid: true; booking: BookingView } | { paid: false; status: string };

/** Payments with Khalti, from the first click until Khalti says how they ended. */
export class PaymentService {
    async start(bookingId: string, userId: string, customer: KhaltiCustomerInfo) {
        await this.settleEarlier(bookingId, userId);

        const { booking, amount } = await bookingService.prepareKhaltiPayment(bookingId, userId);
        const payment = await initiateKhaltiPayment({
            amountNPR: amount,
            purchaseOrderId: booking._id.toString(),
            purchaseOrderName: `${booking.villaName} booking`,
            customerInfo: { ...customer, phone: nepaliMobile(booking.request?.phone) ?? customer.phone },
        });
        await bookingService.recordKhaltiPayment(booking, payment.pidx, amount, payment.expires_in);
        return payment;
    }

    /** Asks Khalti how a payment ended, and counts it when it is complete. */
    async check(bookingId: string, userId: string, pidx: string): Promise<PaymentCheck> {
        return this.settle(await bookingService.findForKhaltiPayment(bookingId, userId, pidx), pidx);
    }

    async settle(booking: IBooking, pidx: string): Promise<PaymentCheck> {
        const bookingId = booking._id.toString();
        const lookup = await lookupKhaltiPayment(pidx);

        if (lookup.status === "Completed" && !lookup.refunded) {
            return { paid: true, booking: await bookingService.confirmKhaltiPayment(bookingId, pidx, lookup.total_amount / 100) };
        }
        const status = lookup.refunded ? "Refunded" : lookup.status;
        if (FAILED.includes(status)) await bookingRepository.setAttemptState(bookingId, pidx, "failed");
        if (status === "Pending") await bookingService.keepWhilePending(booking, pidx);
        return { paid: false, status };
    }

    // A guest who paid but never came back to our page would otherwise be asked
    // to pay a second time.
    private async settleEarlier(bookingId: string, userId: string): Promise<void> {
        const booking = await bookingService.findOwn(bookingId, userId);
        const since = Date.now() - 48 * HOUR_MS;
        const earlier = (booking.khaltiAttempts ?? []).filter(
            (attempt) => ["open", "pending"].includes(attempt.state) && attempt.startedAt.getTime() > since
        );
        for (const { pidx } of earlier) {
            const result = await this.settle(booking, pidx).catch((error) => {
                if (error instanceof HttpException) throw error;
                console.error(`Could not check Khalti payment ${pidx}:`, error);
                return null;
            });
            if (result?.paid) throw new HttpException(409, "Your earlier payment went through, so there is no need to pay again");
            if (result?.status === "Pending")
                throw new HttpException(409, "Khalti is still checking your earlier payment. Please don't pay again");
        }
    }
}
