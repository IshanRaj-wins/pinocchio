import { createMailHandler } from "./handler";

// Node runtime: mailauth needs DNS and Buffer.
export const runtime = "nodejs";
// DNS key lookups can be slow for a message with several signatures.
export const maxDuration = 30;

export const POST = createMailHandler();
