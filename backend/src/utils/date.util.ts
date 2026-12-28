const DAY_MS = 24 * 60 * 60 * 1000;
const NEPAL_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;

/**
 * Turns any moment into the calendar day it falls on in Nepal, stored as
 * midnight UTC of that day. "2026-09-01" and a phone's midnight in Kathmandu
 * ("2026-08-31T18:15:00Z") both become 1 September.
 */
export function toNepalDay(value: Date | string): Date {
    const nepalTime = new Date(value).getTime() + NEPAL_OFFSET_MS;
    return new Date(Math.floor(nepalTime / DAY_MS) * DAY_MS);
}

export function nightsBetween(checkIn: Date, checkOut: Date): number {
    return Math.round((checkOut.getTime() - checkIn.getTime()) / DAY_MS);
}

/** Every night of a stay. The check-out day is free for the next guest. */
export function listNights(checkIn: Date, checkOut: Date): Date[] {
    return Array.from(
        { length: nightsBetween(checkIn, checkOut) },
        (_, index) => new Date(checkIn.getTime() + index * DAY_MS)
    );
}
