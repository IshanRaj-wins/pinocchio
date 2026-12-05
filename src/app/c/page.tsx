import type { Metadata } from "next";
import { CertificateView } from "./CertificateView";

export const metadata: Metadata = {
  title: "Certificate · Pinocchio",
  robots: { index: false, follow: false },
};

/** /c#<seal>: the printable A4 certificate. The seal stays in the fragment and is decoded on the device. */
export default function CertificatePage() {
  return <CertificateView />;
}
