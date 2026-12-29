import { cookies } from "next/headers";
import { OPENED_COOKIE } from "@/lib/i18n/config";
import Logo from "./Logo";

/** Lifts from the landing page when a visit starts there. Only styles move it, so it can't stay shut. */
export default async function Curtain() {
  if ((await cookies()).has(OPENED_COOKIE)) return null;
  return <div className="vk-curtain" aria-hidden="true"><Logo /></div>;
}
