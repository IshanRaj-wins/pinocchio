import 'server-only';
import { sha256, toHex, utf8 } from '@/lib/bytes';

// In memory, so each server instance counts on its own: a speed bump, not a wall.
// The IP is only ever held as a salted hash with a salt that never leaves this process; it is never logged or stored.
const SALT = toHex(crypto.getRandomValues(new Uint8Array(16)));

/** the client IP: Vercel overwrites x-forwarded-for and sets x-real-ip to the same value */
export function clientIp(req: { headers: Pick<Headers, 'get'> }): string {
  return req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** records one request for this IP at time now (ms); false if it is over the limit */
  async allow(ip: string, now: number): Promise<boolean> {
    const key = toHex(await sha256(utf8(SALT + ip)));
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    this.sweep(now);
    return true;
  }

  /** forgets IPs whose hits have all expired, so the map can't grow without bound */
  private sweep(now: number): void {
    if (this.hits.size < 1000) return;
    for (const [key, times] of this.hits) if (times.every((t) => now - t >= this.windowMs)) this.hits.delete(key);
  }
}
