// The verdict, said once more in Kannada under the English headline (ಮುದ್ರೆ = "seal"). It is a
// translation of the stamp's own sub-line, never a new claim. Wording to be checked by a Kannada reader
// before the final pitch.
import type { Verdict } from "@/lib/seal";

export const KANNADA_VERDICT: Record<Verdict, string> = {
  GENUINE: "ಮುದ್ರೆಗೆ ಹೊಂದಿಕೆಯಾಗಿದೆ",
  FORGED: "ಮುದ್ರೆಗೆ ಹೊಂದಿಕೆಯಾಗುವುದಿಲ್ಲ",
  CANT_TELL: "ಖಚಿತವಾಗಿ ಹೇಳಲಾಗುವುದಿಲ್ಲ. ಮತ್ತೆ ಫೋಟೋ ತೆಗೆಯಿರಿ.",
  NOT_SEALED: "ಮಾನ್ಯವಾದ ಮುದ್ರೆ ಸಿಗಲಿಲ್ಲ",
};
