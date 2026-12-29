import "server-only";
import { API_BASE } from "./endpoint";
import { getServerToken } from "./server-cookies";

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; message: string };

export async function callTeamApi<T>(token: string, path: string, method = "GET", body?: object): Promise<T> {
  const res = await fetch(`${API_BASE}/admin${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body),
    cache: "no-store",
  });
  const answer = await res.json();
  if (!res.ok || !answer.success) throw new Error(answer.message || "Something went wrong");
  return answer.data;
}

export async function runForTeam<T>(work: (token: string) => Promise<T>): Promise<Result<T>> {
  const token = await getServerToken();
  if (!token) return { ok: false, message: "Log in again to continue" };
  try {
    return { ok: true, data: await work(token) };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Something went wrong" };
  }
}
