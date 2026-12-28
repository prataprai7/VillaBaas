import { BookingModel, IBooking } from "../models/booking.model";

export interface IBookingRepository {
    create(data: Partial<IBooking>): Promise<IBooking>;
    findByUser(userId: string): Promise<IBooking[]>;
    findById(id: string): Promise<IBooking | null>;
    markPaid(id: string, pidx: string): Promise<IBooking | null>;
    markCancelled(id: string): Promise<IBooking | null>;
    addKhaltiPayment(id: string, pidx: string): Promise<void>;
    addRefundDue(id: string, pidx: string): Promise<void>;
    findPaidWithoutVillaId(villaName: string | undefined, location: string | undefined, from: Date, to: Date): Promise<IBooking[]>;
}

export class BookingMongoRepository implements IBookingRepository {
    async create(data: Partial<IBooking>): Promise<IBooking> {
        return BookingModel.create(data);
    }

    async findByUser(userId: string): Promise<IBooking[]> {
        return BookingModel.find({ userId }).sort({ createdAt: -1 });
    }

    async findById(id: string): Promise<IBooking | null> {
        return BookingModel.findById(id);
    }

    // Both changes only apply to an unpaid booking, so paying and cancelling at
    // the same moment can't both succeed. They return null when they don't apply.
    async markPaid(id: string, pidx: string): Promise<IBooking | null> {
        return BookingModel.findOneAndUpdate(
            { _id: id, status: "unpaid" },
            { status: "paid", paymentMethod: "khalti", khaltiPaidPidx: pidx },
            { new: true }
        );
    }

    async markCancelled(id: string): Promise<IBooking | null> {
        return BookingModel.findOneAndUpdate(
            { _id: id, status: "unpaid" },
            { status: "cancelled" },
            { new: true }
        );
    }

    async addKhaltiPayment(id: string, pidx: string): Promise<void> {
        await BookingModel.updateOne({ _id: id }, { $addToSet: { khaltiPidxs: pidx } });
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
