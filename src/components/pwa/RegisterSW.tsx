"use client";

import { useEffect } from "react";

/** Registers /sw.js in production only (a service worker in `next dev` serves stale code). */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* no service worker: the site still works online */
    });
  }, []);
  return null;
}
