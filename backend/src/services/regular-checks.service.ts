import { BookingMongoRepository } from "../repositories/booking.repository";
import { HttpException } from "../exceptions/http-exception";
import { mailGuest } from "../utils/mail-guest.util";
import { toNepalDay } from "../utils/date.util";
import * as mail from "./email.service";
import { PaymentService } from "./payment.service";

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const EVERY_MS = 5 * MINUTE_MS;
const REMIND_DAYS_BEFORE = 3;
const MOST_EMAILS = 50; // in one round

const bookingRepository = new BookingMongoRepository();
const paymentService = new PaymentService();

/** Counts payments of guests who paid but didn't come back from Khalti's page. */
export async function checkOpenPayments(now = new Date()): Promise<void> {
    const bookings = await bookingRepository.findWithOpenAttempts(
        new Date(now.getTime() - 3 * DAY_MS),
        new Date(now.getTime() - 2 * MINUTE_MS), // leave a guest who is just coming back to the page
        50
    );
    for (const booking of bookings) {
        for (const attempt of booking.khaltiAttempts) {
            if (attempt.state !== "open" && attempt.state !== "pending") continue;
            await paymentService.settle(booking, attempt.pidx).catch((error) => {
                // An HttpException says what happened to the money and is already recorded.
                if (!(error instanceof HttpException)) console.error(`Could not check Khalti payment ${attempt.pidx}:`, error);
            });
        }
    }
}

export async function tellAboutUnanswered(now = new Date()): Promise<void> {
    for (let i = 0; i < MOST_EMAILS; i++) {
        const booking = await bookingRepository.takeUnansweredRequest(now);
        if (!booking) return;
        await mailGuest(booking, (to, name) => mail.sendRequestClosedEmail(to, name, booking));
    }
}

export async function remindAboutRest(now = new Date()): Promise<void> {
    const dueBefore = new Date(toNepalDay(now).getTime() + REMIND_DAYS_BEFORE * DAY_MS);
    for (let i = 0; i < MOST_EMAILS; i++) {
        const booking = await bookingRepository.takeRestReminder(now, dueBefore);
        if (!booking) return;
        await mailGuest(booking, (to, name) => mail.sendRestReminderEmail(to, name, booking));
    }
}

/** Runs while the server is up. Each check can be missed or repeated without harm. */
export function startRegularChecks(): void {
    let running = false;
    setInterval(async () => {
        if (running) return;
        running = true;
        for (const check of [checkOpenPayments, tellAboutUnanswered, remindAboutRest]) {
            await check().catch((error) => console.error(`${check.name} failed:`, error));
        }
        running = false;
    }, EVERY_MS).unref();
}
