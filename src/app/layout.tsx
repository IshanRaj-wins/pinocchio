import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Condensed, Noto_Serif_Kannada } from "next/font/google";
import { RegisterSW } from "@/components/pwa/RegisterSW";
import { Toaster } from "@/components/ui/Toaster";
import "./globals.css";

// All fonts go through next/font: self-hosted, so they fit CSP font-src 'self' and work offline.
const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});
const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const plexCond = IBM_Plex_Sans_Condensed({ variable: "--font-plex-cond", subsets: ["latin"], weight: ["500", "600"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });
const kannada = Noto_Serif_Kannada({
  variable: "--font-noto-kannada",
  subsets: ["kannada"],
  weight: ["600"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Pinocchio: paper can lie, Pinocchio can tell",
  description: "A signed seal on every certificate. One phone photo shows exactly which printed field was forged.",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Pinocchio", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#F3EFE6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bodoni.variable} ${plex.variable} ${plexCond.variable} ${plexMono.variable} ${kannada.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper text-ink">
        {children}
        <Toaster />
        <RegisterSW />
      </body>
    </html>
  );
}
