import type { MetadataRoute } from "next";

// Installable PWA: opens straight on X-Ray, the screen people need with a paper in their hand.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pinocchio",
    short_name: "Pinocchio",
    description:
      "Paper can lie. Pinocchio can tell: check a certificate's seal and see which printed field was forged.",
    start_url: "/xray",
    scope: "/",
    display: "standalone",
    background_color: "#F3EFE6",
    theme_color: "#F3EFE6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
