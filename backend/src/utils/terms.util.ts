const DAY_MS = 24 * 60 * 60 * 1000;

/** What a host asks for. Anything missing is not known yet, and we don't guess it. */
export interface VillaTerms {
    advancePercent?: number;
    advanceAmount?: number; // NPR
    /** A guest gets everything back when they cancel at least this many days before arrival. */
    refundDays?: number;
}

/**
 * What books the villa, and the last day for a full refund. Keep in step with
 * frontend/lib/terms.ts, which shows the same before the guest asks.
 */
export function stayTerms(terms: VillaTerms | null | undefined, total: number, checkIn: Date) {
    const advance = terms?.advanceAmount
        ? Math.min(total, terms.advanceAmount)
        : terms?.advancePercent
            ? Math.round((total * terms.advancePercent) / 100)
            : undefined;
    const refundUntil =
        terms?.refundDays === undefined ? undefined : new Date(checkIn.getTime() - terms.refundDays * DAY_MS);
    return { advance, refundUntil };
}
