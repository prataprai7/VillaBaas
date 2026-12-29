import { addDays } from "./dates";

/**
 * What a host asks for first and until when cancelling is free. Same rules as
 * backend/src/utils/terms.util.ts, which decides what the guest really pays.
 * Change both together.
 */
export interface VillaTerms {
  advancePercent?: number;
  advanceAmount?: number;
  refundDays?: number;
}

export interface StayTerms {
  /** NPR that books the villa. Missing until the host tells us. */
  advance?: number;
  /** Last day to cancel for a full refund, and to pay the rest. */
  refundUntil?: string;
}

export function stayTerms(terms: VillaTerms | null | undefined, total: number, checkIn: string, today: string): StayTerms {
  const refundUntil = terms?.refundDays === undefined ? undefined : addDays(checkIn, -terms.refundDays);
  // Too late for a refund means the full price at once.
  if (refundUntil && today > refundUntil) return { advance: total, refundUntil };

  const advance = terms?.advanceAmount
    ? Math.min(total, terms.advanceAmount)
    : terms?.advancePercent
      ? Math.round((total * terms.advancePercent) / 100)
      : undefined;
  return { advance, refundUntil };
}
