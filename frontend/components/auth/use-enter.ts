"use client";

import { useRouter } from "next/navigation";
import type { FormAnswer } from "@/lib/actions/auth-action";
import { useAuth } from "@/lib/contexts/AuthContext";

/** Goes on to the site after logging in. */
export function useEnter() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  return ({ to = "/" }: FormAnswer) => {
    refreshUser(); // the header shows who is logged in
    router.replace(to); // so that going back skips the form
  };
}
