import 'server-only';
import type { ApiError } from '@/lib/contracts';

const STATUS: Record<ApiError['error'], number> = {
  bad_request: 400,
  unauthorized: 401,
  not_found: 404,
  too_large: 413,
  rate_limited: 429,
  server_error: 500,
};

export const json = <T>(data: T, status = 200): Response => Response.json(data, { status });

/** The one error shape. The message never carries secrets, stack traces or request bodies. */
export const error = (code: ApiError['error'], message: string): Response =>
  Response.json({ error: code, message } satisfies ApiError, { status: STATUS[code] });

/** Reads a JSON body of at most maxBytes; null if too large, undefined if not JSON. */
export async function readJson(req: Request, maxBytes: number): Promise<unknown | null | undefined> {
  const text = await req.text();
  if (new TextEncoder().encode(text).length > maxBytes) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/** Constant-time string comparison for passcodes. */
export function safeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}

/** One JSON line per event. Never request bodies, IPs, keys, names or seals. */
export function logEvent(route: string, event: string, fields: { ms?: number; error?: string; model?: string; id?: string } = {}): void {
  console.log(JSON.stringify({ route, event, ...fields }));
}
