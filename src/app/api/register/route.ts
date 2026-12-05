import { createRegisterHandler } from "./handler";

// Node runtime for the Supabase client.
export const runtime = "nodejs";
// Never prerendered at build: the register is read on every request.
export const dynamic = "force-dynamic";

export const GET = createRegisterHandler();
