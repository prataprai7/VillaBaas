"use client";

import { useEffect, useState } from "react";
import { readNextPath } from "./next-path";

/** The ?next= of this page. Null while the page is still being drawn on the server. */
export function useNextPath(): string | null {
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => setNext(readNextPath(window.location.search)), []);
  return next;
}
