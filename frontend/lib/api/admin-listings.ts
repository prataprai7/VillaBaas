import type { Listing } from "@/lib/listing";

/** A new villa as the team gets it (backend: listing.service.ts, listSent). Everything is filled in. */
export interface SentListing extends Required<Omit<Listing, "note" | "place">> {
  /** Area and town, the way guests see it. */
  where: string;
  houseRules: string[];
  /** Null when the account was deleted. */
  account: { name: string; email: string } | null;
}
