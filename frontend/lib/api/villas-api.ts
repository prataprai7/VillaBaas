import type { NightPrice, VillaPricing } from "../pricing";
import type { VillaTerms } from "../terms";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8089";

export interface Villa {
  _id: string;
  name: string;
  location: string;
  address: string;
  price: number;
  rating: number;
  reviews: number;
  guests: number;
  rooms: number;
  beds?: number;
  baths: number;
  tag: "popular" | "new" | "immediate";
  type: string;
  img: string;
  additionalImages: string[];
  amenities: string[];
  breakfastIncluded: boolean;
  dinnerIncluded: boolean;
  description: string;
  houseRules: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;

  // Only on villas that have been filled in for the VillaKhoj pages.
  slug?: string;
  place?: string;
  area?: string;
  categories?: string[];
  pricing?: VillaPricing;
  nightPrices?: NightPrice[];
  terms?: VillaTerms;
  externalRating?: { score: number; outOf: number; source: string; reviews?: number };
  photos?: { url: string; caption: string }[];
  checkIn?: string;
  checkOut?: string;
  road?: string;
  parking?: string;
  notIncluded?: string[];
}

interface ApiEnvelope<T> {
  status: number;
  success: boolean;
  message: string;
  data: T;
}

async function unwrap<T>(res: Response): Promise<T> {
  const body: ApiEnvelope<T> = await res.json();
  if (!res.ok || !body.success) {
    throw new Error(body.message || "Request failed");
  }
  return body.data;
}

export async function getAllVillas(params?: { page?: number; limit?: number; search?: string }): Promise<Villa[]> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.search) query.set("search", params.search);

  const qs = query.toString();
  const res = await fetch(`${API_URL}/api/v1/villas${qs ? `?${qs}` : ""}`);
  return unwrap<Villa[]>(res);
}

export async function getVillaById(id: string): Promise<Villa> {
  const res = await fetch(`${API_URL}/api/v1/villas/${id}`);
  return unwrap<Villa>(res);
}

/** Nights from `from` up to, not including, `to` that are already booked. */
export async function getTakenNights(id: string, from: string, to: string): Promise<string[]> {
  const res = await fetch(`${API_URL}/api/v1/villas/${id}/taken-nights?from=${from}&to=${to}`);
  return unwrap<string[]>(res);
}

/** Ids of the villas that are booked for at least one of these nights. */
export async function getUnavailableVillaIds(from: string, to: string, signal?: AbortSignal): Promise<string[]> {
  const res = await fetch(`${API_URL}/api/v1/villas/unavailable?from=${from}&to=${to}`, { signal });
  return unwrap<string[]>(res);
}

// Villa images are stored as relative paths like "/uploads/xyz.jpg" — these
// resolve against the backend (where the file actually lives), not the
// frontend's own origin. Absolute URLs (e.g. from seed data) pass through unchanged.
export function resolveImageUrl(path: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_URL}${path}`;
}
