import mongoose from "mongoose";
import { BlockReason, BookedNightModel, IBookedNight } from "../models/booked-night.model";
import { listNights } from "../utils/date.util";

const MAX_CLAIM_ATTEMPTS = 5;

export interface NightsClaim {
    villaId: mongoose.Types.ObjectId;
    bookingId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    checkIn: Date;
    checkOut: Date;
}

export class BookedNightMongoRepository {
    /**
     * Takes every night of a stay for one booking, or none of them. Safe to call
     * again for the same booking, which then only updates expiresAt.
     * Returns false when another booking has any of the nights.
     */
    async claim(stay: NightsClaim, expiresAt: Date | null): Promise<boolean> {
        const { villaId, bookingId, userId } = stay;
        const nights = listNights(stay.checkIn, stay.checkOut);

        await BookedNightModel.init(); // the unique index must exist first

        // Free nights nobody is paying for any more, and nights this same guest
        // was holding in an earlier attempt that they are now replacing.
        await BookedNightModel.deleteMany({
            villaId,
            night: { $in: nights },
            bookingId: { $ne: bookingId },
            $or: [
                { expiresAt: { $lte: new Date() } },
                { expiresAt: { $ne: null }, userId },
            ],
        });

        await BookedNightModel.updateMany({ bookingId }, { expiresAt });

        for (let attempt = 0; attempt < MAX_CLAIM_ATTEMPTS; attempt++) {
            const owned = await BookedNightModel.find({ bookingId });
            const ownedTimes = new Set(owned.map((n) => n.night.getTime()));
            const missing = nights.filter((night) => !ownedTimes.has(night.getTime()));
            if (missing.length === 0) return true;

            try {
                await BookedNightModel.insertMany(
                    missing.map((night) => ({ villaId, night, bookingId, userId, expiresAt }))
                );
                return true;
            } catch (error: any) {
                if (error?.code !== 11000) throw error;

                const takenByOther = await BookedNightModel.exists({
                    villaId,
                    night: { $in: nights },
                    bookingId: { $ne: bookingId },
                });
                if (takenByOther) break;
                // Otherwise a second request for this same booking got there
                // first, so look again at what the booking now has.
            }
        }

        await this.release(bookingId);
        return false;
    }

    // Nights from `from` up to, not including, `to` that are booked or being paid for.
    async findTaken(from: Date, to: Date, villaId?: mongoose.Types.ObjectId): Promise<IBookedNight[]> {
        return BookedNightModel.find({
            ...(villaId && { villaId }),
            night: { $gte: from, $lt: to },
            $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
        });
    }

    /** Blocks nights for the host, all or none. Returns false when a guest has one of them. */
    async block(villaId: mongoose.Types.ObjectId, nights: Date[], reason: BlockReason): Promise<boolean> {
        const these = { villaId, night: { $in: nights } };
        const guests = { ...these, blocked: { $exists: false } };

        await BookedNightModel.init(); // the unique index must exist first
        await BookedNightModel.deleteMany({ ...guests, expiresAt: { $lte: new Date() } });

        for (let attempt = 0; attempt < MAX_CLAIM_ATTEMPTS; attempt++) {
            if (await BookedNightModel.exists(guests)) return false;
            const blocked = new Set((await BookedNightModel.find(these)).map((n) => n.night.getTime()));
            const added = nights
                .filter((night) => !blocked.has(night.getTime()))
                .map((night) => ({ _id: new mongoose.Types.ObjectId(), villaId, night, blocked: reason, expiresAt: null }));
            try {
                await BookedNightModel.insertMany(added);
            } catch (error: any) {
                if (error?.code !== 11000) throw error;
                // Someone took a night just now. Undo, and look again at who it was.
                await BookedNightModel.deleteMany({ _id: { $in: added.map((n) => n._id) } });
                continue;
            }
            await BookedNightModel.updateMany({ ...these, blocked: { $exists: true } }, { blocked: reason });
            return true;
        }
        return false;
    }

    async unblock(villaId: mongoose.Types.ObjectId, nights: Date[]): Promise<void> {
        await BookedNightModel.deleteMany({ villaId, night: { $in: nights }, blocked: { $exists: true } });
    }

    async release(bookingId: mongoose.Types.ObjectId): Promise<void> {
        await BookedNightModel.deleteMany({ bookingId });
    }
}
