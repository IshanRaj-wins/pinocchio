// The Public Register (docs/ARCHITECTURE.md section F, supabase/schema.sql): write path, whole-snapshot
// read, and the chain check. Safe to import in the browser: the service-role client is passed in by the
// caller, so nothing here reads secrets.
import type { SupabaseClient } from "@supabase/supabase-js";
import { sha256, toHex, utf8 } from "@/lib/bytes";
import type { RegisterEntry, RegisterSnapshot } from "@/lib/contracts";

/** What the issuer needs from the register. Tests use an in-memory fake with the same shape. */
export interface SealRegister {
  /** Takes the next certificate number. Taken BEFORE signing, because the ID is inside the signed payload. */
  nextSealNo(): Promise<number>;
  /** Appends one hash-chained entry. Throws if the database refuses it. */
  append(entry: {
    sealId: string;
    payloadHash: string;
    kid: string;
    issuedAt: Date;
  }): Promise<void>;
}

/** The real register: the SQL functions next_seal_no() and append_entry() in supabase/schema.sql. */
export function supabaseRegister(db: SupabaseClient): SealRegister {
  return {
    async nextSealNo() {
      const { data, error } = await db.rpc("next_seal_no");
      if (error) throw new Error(`next_seal_no failed: ${error.message}`);
      return Number(data);
    },
    async append(entry) {
      const { error } = await db.rpc("append_entry", {
        p_seal_id: entry.sealId,
        p_payload_hash: entry.payloadHash,
        p_kid: entry.kid,
        p_issued_at: entry.issuedAt.toISOString(),
      });
      if (error) throw new Error(`append_entry failed: ${error.message}`);
    },
  };
}

// ---------- revoke ----------

export type RevokeOutcome = "revoked" | "already-revoked" | "not-found";

/** Marks one entry revoked. Only a first revocation matches; the database trigger refuses any other change. */
export async function supabaseRevoke(
  db: SupabaseClient,
  sealId: string,
  reason: string,
  at: Date,
): Promise<RevokeOutcome> {
  const changed = await db
    .from("register")
    .update({ revoked_at: at.toISOString(), revoke_reason: reason })
    .eq("seal_id", sealId)
    .is("revoked_at", null)
    .select("seq");
  if (changed.error) throw new Error(`revoke failed: ${changed.error.message}`);
  if (changed.data?.length) return "revoked";
  const found = await db.from("register").select("seq").eq("seal_id", sealId);
  if (found.error) throw new Error(`revoke failed: ${found.error.message}`);
  return found.data?.length ? "already-revoked" : "not-found";
}

// ---------- read ----------

/** One row as the database returns it: a RegisterEntry whose timestamps may be spelled "+00:00". */
export type RegisterRow = RegisterEntry;

const COLUMNS =
  "seq, seal_id, payload_hash, kid, issued_at, prev_hash, entry_hash, revoked_at, revoke_reason";
const PAGE = 1000;

/**
 * Every row, oldest first. Asks for "the rows after the last one seen" until none come back, so a
 * server-side row cap cannot silently shorten the register.
 */
export async function readRegisterRows(
  db: SupabaseClient,
): Promise<RegisterRow[]> {
  const rows: RegisterRow[] = [];
  let after = 0;
  for (;;) {
    const { data, error } = await db
      .from("register")
      .select(COLUMNS)
      .gt("seq", after)
      .order("seq", { ascending: true })
      .limit(PAGE);
    if (error) throw new Error(`register read failed: ${error.message}`);
    const page = (data ?? []) as unknown as RegisterRow[];
    if (page.length === 0) return rows;
    rows.push(...page);
    after = Number(page[page.length - 1].seq);
  }
}

// ---------- chain ----------

export const GENESIS_HASH = "0".repeat(64);
const CHAIN_TAG = "PINOCCHIO-REG1";

/** UTC with milliseconds: the exact spelling append_entry() hashes. */
const isoMillis = (time: string): string => new Date(time).toISOString();

export function buildSnapshot(
  rows: RegisterRow[],
  now: Date,
): RegisterSnapshot {
  const entries: RegisterEntry[] = rows.map((r) => ({
    seq: Number(r.seq),
    seal_id: r.seal_id,
    payload_hash: r.payload_hash,
    kid: r.kid,
    issued_at: isoMillis(r.issued_at),
    prev_hash: r.prev_hash,
    entry_hash: r.entry_hash,
    revoked_at: r.revoked_at === null ? null : isoMillis(r.revoked_at),
    revoke_reason: r.revoke_reason,
  }));
  return {
    head: entries.at(-1)?.entry_hash ?? GENESIS_HASH,
    count: entries.length,
    generated_at: now.toISOString(),
    entries,
  };
}

/** sha256("PINOCCHIO-REG1" || prev_hash || seal_id || payload_hash || issued_at), hex. */
export async function entryHash(
  e: Pick<
    RegisterEntry,
    "prev_hash" | "seal_id" | "payload_hash" | "issued_at"
  >,
): Promise<string> {
  return toHex(
    await sha256(
      utf8(CHAIN_TAG + e.prev_hash + e.seal_id + e.payload_hash + e.issued_at),
    ),
  );
}

export interface LinkCheck {
  seq: number;
  /** prev_hash is the entry_hash of the row before (genesis for the first), and seq moves forward. */
  linkOk: boolean;
  /** entry_hash is what this row's own contents hash to. */
  hashOk: boolean;
}

export interface ChainReport {
  ok: boolean;
  links: LinkCheck[];
  headOk: boolean;
  countOk: boolean;
}

/**
 * Recomputes the chain from the snapshot alone. A pass means the list is consistent with itself.
 * It cannot show that nobody rebuilt the whole chain or dropped the newest rows together with the head,
 * and revoked_at is outside the hash.
 */
export async function verifyChain(
  snapshot: RegisterSnapshot,
): Promise<ChainReport> {
  const links: LinkCheck[] = [];
  let prevHash = GENESIS_HASH;
  let prevSeq = 0;
  for (const e of snapshot.entries) {
    links.push({
      seq: e.seq,
      linkOk: e.prev_hash === prevHash && e.seq > prevSeq,
      hashOk: (await entryHash(e)) === e.entry_hash,
    });
    prevHash = e.entry_hash;
    prevSeq = e.seq;
  }
  const headOk = snapshot.head === prevHash;
  const countOk = snapshot.count === snapshot.entries.length;
  return {
    ok: headOk && countOk && links.every((l) => l.linkOk && l.hashOk),
    links,
    headOk,
    countOk,
  };
}
