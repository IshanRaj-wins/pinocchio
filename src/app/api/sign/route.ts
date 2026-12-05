import { createSignHandler } from "./handler";

// Node runtime: the handler uses the Supabase client and Node's crypto.
export const runtime = "nodejs";

export const POST = createSignHandler();
