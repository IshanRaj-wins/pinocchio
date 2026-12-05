"use client";

import { Toaster as Sonner } from "sonner";

/** sonner with its own look switched off: one quiet ink bar ("Copied", "Sealed", "Back online…"). */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      offset={{ bottom: 24 }}
      mobileOffset={{ bottom: 24 }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-[2px] bg-ink px-4 py-3 text-sm text-paper-3",
          icon: "shrink-0",
        },
      }}
    />
  );
}
