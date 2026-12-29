import { IBooking } from "../models/booking.model";
import { UserMongoRepository } from "../repositories/user.repository";
import { VillaMongoRepository } from "../repositories/villa.repository";

const userRepository = new UserMongoRepository();
const villaRepository = new VillaMongoRepository();

/** Writes to the host of a booking, if they log in themselves. Says if that worked. A failed email is only logged. */
export async function mailHost(booking: IBooking, send: (to: string) => Promise<void>): Promise<boolean> {
    try {
        const villa = booking.villaId && (await villaRepository.getWithOwner(booking.villaId.toString()));
        const owner = villa?.ownerId && (await userRepository.getUserById(villa.ownerId.toString()));
        if (!owner?.hostSince) return false;
        await send(owner.email);
        return true;
    } catch (error) {
        console.error(`Failed to email the host of booking ${booking._id}:`, error);
        return false;
    }
}
