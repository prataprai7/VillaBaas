import { BookingModel, BookingPayment, BookingTerms, DeclineReason, IBooking, KhaltiAttempt, VillaHost } from "../models/booking.model";
import { IVilla } from "../models/villa.model";

// Older bookings have no list of payments at all.
const samePayments = ({ payments }: IBooking) =>
    payments?.length ? { payments: { $size: payments.length } } : { "payments.0": { $exists: false } };

export class BookingMongoRepository {
    async create(data: Partial<IBooking>): Promise<IBooking> {
        return BookingModel.create(data);
    }

    async findByUser(userId: string): Promise<IBooking[]> {
        return BookingModel.find({ userId }).sort({ createdAt: -1 });
    }

    async findById(id: string): Promise<IBooking | null> {
        return BookingModel.findById(id);
    }

    // The changes below only apply while the booking is still as the caller read
    // it, so two of them at the same moment can't both succeed. They return null
    // when they don't apply.

    async addPayment(booking: IBooking, payment: BookingPayment): Promise<IBooking | null> {
        return BookingModel.findOneAndUpdate(
            { _id: booking._id, status: booking.status, ...samePayments(booking) },
            {
                $set: {
                    status: "paid",
                    paymentMethod: "khalti",
                    ...(booking.status === "unpaid" && { khaltiPaidPidx: payment.pidx }),
                },
                $push: { payments: payment },
            },
            { new: true }
        );
    }

    async markCancelled(booking: IBooking, refundAmount: number): Promise<IBooking | null> {
        return BookingModel.findOneAndUpdate(
            { _id: booking._id, status: booking.status, ...samePayments(booking) },
            {
                $set: {
                    status: "cancelled",
                    ...(refundAmount > 0 && { refund: { amount: refundAmount, dueAt: new Date() } }),
                },
            },
            { new: true }
        );
    }

    async addKhaltiAttempt(id: string, attempt: KhaltiAttempt): Promise<void> {
        await BookingModel.updateOne(
            { _id: id },
            { $addToSet: { khaltiPidxs: attempt.pidx }, $push: { khaltiAttempts: attempt } }
        );
    }

    async setAttemptState(id: string, pidx: string, state: KhaltiAttempt["state"]): Promise<void> {
        await BookingModel.updateOne(
            { _id: id, "khaltiAttempts.pidx": pidx },
            { $set: { "khaltiAttempts.$.state": state } }
        );
    }

    /** Only ever moves the end of the hold later. */
    async extendHold(id: string, holdUntil: Date): Promise<void> {
        await BookingModel.updateOne({ _id: id }, { $max: { holdUntil } });
    }

    // Requests

    async acceptRequest(id: string, payBy: Date, host: VillaHost, terms: BookingTerms): Promise<IBooking | null> {
        return this.answerRequest(id, "accepted", { "request.payBy": payBy, holdUntil: payBy, host, terms });
    }

    async declineRequest(id: string, reason?: DeclineReason): Promise<IBooking | null> {
        return this.answerRequest(id, "declined", {
            status: "cancelled",
            ...(reason && { "request.declineReason": reason }),
        });
    }

    private async answerRequest(id: string, answer: "accepted" | "declined", changes: object): Promise<IBooking | null> {
        return BookingModel.findOneAndUpdate(
            {
                _id: id,
                status: "unpaid",
                "request.answer": { $exists: false },
                "request.answerBy": { $gt: new Date() },
            },
            { $set: { "request.answer": answer, "request.answeredAt": new Date(), ...changes } },
            { new: true }
        );
    }

    /** Requests this guest sent that are not answered yet, or answered yes and not paid. */
    async findOpenRequests(userId: string): Promise<IBooking[]> {
        return BookingModel.find({ userId, status: "unpaid", request: { $exists: true } });
    }

    /** For the team: requests and every booking that money has moved for, newest first. */
    async findForTeam(limit: number): Promise<IBooking[]> {
        return BookingModel.find({
            $or: [{ request: { $exists: true } }, { status: "paid" }, { "khaltiRefundsDue.0": { $exists: true } }],
        })
            .sort({ createdAt: -1 })
            .limit(limit)
            .populate("userId", "firstName lastName email");
    }

    /** Bookings of these villas that end after a day, also those from before villaId was stored. */
    async findForVillas(villas: Pick<IVilla, "_id" | "name" | "location">[], endsAfter: Date): Promise<IBooking[]> {
        return BookingModel.find({
            checkOut: { $gte: endsAfter },
            $or: [
                { villaId: { $in: villas.map((villa) => villa._id) } },
                ...villas.map(({ name, location }) => ({
                    villaId: { $exists: false },
                    status: "paid",
                    villaName: name,
                    location,
                })),
            ],
        })
            .sort({ checkIn: 1 })
            .populate("userId", "firstName lastName");
    }

    async markRefundSent(id: string): Promise<IBooking | null> {
        return BookingModel.findOneAndUpdate(
            { _id: id, "refund.amount": { $gt: 0 }, "refund.sentAt": { $exists: false } },
            { $set: { "refund.sentAt": new Date() } },
            { new: true }
        );
    }

    async removeRefundDue(id: string, pidx: string): Promise<IBooking | null> {
        return BookingModel.findOneAndUpdate(
            { _id: id, khaltiRefundsDue: pidx },
            { $pull: { khaltiRefundsDue: pidx } },
            { new: true }
        );
    }

    // Regular checks

    async findWithOpenAttempts(startedAfter: Date, startedBefore: Date, limit: number): Promise<IBooking[]> {
        return BookingModel.find({
            khaltiAttempts: {
                $elemMatch: { state: { $in: ["open", "pending"] }, startedAt: { $gt: startedAfter, $lt: startedBefore } },
            },
        }).limit(limit);
    }

    /** Takes the next request nobody answered, so that only one server writes to the guest. */
    async takeUnansweredRequest(now: Date): Promise<IBooking | null> {
        return BookingModel.findOneAndUpdate(
            {
                status: "unpaid",
                "request.answer": { $exists: false },
                "request.answerBy": { $lt: now },
                "request.closedNoticeAt": { $exists: false },
            },
            { $set: { "request.closedNoticeAt": now } },
            { new: true }
        );
    }

    /** Takes the next booking whose rest is due soon, once. */
    async takeRestReminder(now: Date, dueBefore: Date): Promise<IBooking | null> {
        return BookingModel.findOneAndUpdate(
            {
                status: "paid",
                "terms.refundUntil": { $lte: dueBefore },
                checkIn: { $gt: now },
                restReminderAt: { $exists: false },
                $expr: { $lt: [{ $sum: "$payments.amount" }, "$totalPrice"] },
                "payments.0": { $exists: true },
            },
            { $set: { restReminderAt: now } },
            { new: true }
        );
    }

    async addRefundDue(id: string, pidx: string): Promise<void> {
        await BookingModel.updateOne({ _id: id }, { $addToSet: { khaltiRefundsDue: pidx } });
    }

    // Paid bookings from before villaId was stored, touching the given dates.
    // Without a name and location, this looks at every villa.
    async findPaidWithoutVillaId(villaName: string | undefined, location: string | undefined, from: Date, to: Date): Promise<IBooking[]> {
        return BookingModel.find({
            villaId: { $exists: false },
            status: "paid",
            ...(villaName !== undefined && { villaName, location }),
            checkIn: { $lt: to },
            checkOut: { $gt: from },
        });
    }
}
