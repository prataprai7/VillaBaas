import "server-only";
import type { Villa } from "./villas-api";

// Inside Docker the website reaches the API by another address than visitors do.
const API_URL = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8089";
const REFRESH_SECONDS = 60;
const TIMEOUT_MS = 10_000; // the API can take a while to wake up

async function get<T>(path: string): Promise<{ status: number; data: T | null }> {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    next: { revalidate: REFRESH_SECONDS },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return { status: res.status, data: null };
  return { status: res.status, data: (await res.json()).data as T };
}

/** Every open villa, or null when the API can't be reached. */
export async function fetchVillas(): Promise<Villa[] | null> {
  try {
    return (await get<Villa[]>("/villas?limit=100")).data;
  } catch (error) {
    console.error("Could not load the villas", error);
    return null;
  }
}

/** One villa by its web address name or by its id. Null if there is no such villa. */
export async function fetchVilla(slugOrId: string): Promise<Villa | null> {
  const isId = /^[a-f0-9]{24}$/i.test(slugOrId);
  const { status, data } = await get<Villa>(isId ? `/villas/${slugOrId}` : `/villas/slug/${encodeURIComponent(slugOrId)}`);
  if (status === 404 || status === 400) return null;
  if (!data) throw new Error(`The villa could not be loaded (${status})`);
  return data;
}

/** The villa of a booking. Null when it was taken down or can't be loaded: the booking has what matters. */
export async function fetchVillaOf(villaId?: string): Promise<Villa | null> {
  if (!villaId) return null;
  return fetchVilla(villaId).catch((error) => {
    console.error("Could not load the villa of a booking", error);
    return null;
  });
}
