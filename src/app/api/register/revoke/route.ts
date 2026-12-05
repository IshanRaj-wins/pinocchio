import { createRevokeHandler } from "./handler";

// Node runtime for the Supabase client.
export const runtime = "nodejs";

export const POST = createRevokeHandler();
