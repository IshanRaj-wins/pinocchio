/** Largest .eml accepted. Shared by the page (refuse early) and the route (enforce). Vercel's own cap is 4.5 MB. */
export const MAX_EML_BYTES = 4 * 1024 * 1024;
