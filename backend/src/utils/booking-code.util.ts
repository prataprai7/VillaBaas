import { randomInt } from "crypto";

// Without letters and digits that are easy to mix up when read out on the phone.
const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** A code such as VK-7F3KQ2, short enough to say to a host. */
export function newBookingCode(): string {
    return `VK-${Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("")}`;
}
