import { RateLimiter, clientIp } from "@/lib/server/limits";
import { error } from "@/lib/server/respond";
import { createRegisterHandler } from "./handler";

// Node runtime for the Supabase client.
export const runtime = "nodejs";
// Never prerendered at build: the register is read on every request.
export const dynamic = "force-dynamic";

const snapshot = createRegisterHandler();
// Generous: a whole room can sit behind one venue IP. The limit is checked here so that the handler
// still takes no request and so cannot look up a single certificate.
const limiter = new RateLimiter(120, 60_000);

export async function GET(req: Request): Promise<Response> {
  if (!(await limiter.allow(clientIp(req), Date.now())))
    return error(
      "rate_limited",
      "Too many requests from this network. Wait a minute, then try again.",
    );
  return snapshot();
}
