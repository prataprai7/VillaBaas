import { IBooking } from "../models/booking.model";
import { UserMongoRepository } from "../repositories/user.repository";

const userRepository = new UserMongoRepository();

/** Writes to the guest of a booking. A failed email is logged and never undoes what it tells about. */
export async function mailGuest(
    booking: IBooking,
    send: (to: string, name: string) => Promise<void>
): Promise<void> {
    try {
        const user = await userRepository.getUserById(booking.userId.toString());
        if (user?.email) await send(user.email, booking.request?.guestName ?? `${user.firstName} ${user.lastName}`);
    } catch (error) {
        console.error(`Failed to email the guest of booking ${booking._id}:`, error);
    }
}
