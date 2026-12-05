"use client";

import { useEffect, useState } from "react";

export type CopyStatus = "idle" | "copied" | "failed";

/** Copy text to the clipboard. The status stays 'copied' or 'failed' for a few seconds so the UI can say so. */
export function useCopy() {
  const [status, setStatus] = useState<CopyStatus>("idle");
  useEffect(() => {
    if (status === "idle") return;
    const id = setTimeout(
      () => setStatus("idle"),
      status === "failed" ? 4000 : 2000,
    );
    return () => clearTimeout(id);
  }, [status]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      // clipboard blocked (no permission or not HTTPS): say so, the text stays selectable
      setStatus("failed");
    }
  }
  return {
    status,
    copied: status === "copied",
    failed: status === "failed",
    copy,
  };
}
