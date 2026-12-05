// The Public Register's write path (docs/ARCHITECTURE.md section F, supabase/schema.sql).
// Server only: the service-role client is passed in by the caller, so nothing here reads secrets.
import type { SupabaseClient } from "@supabase/supabase-js";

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
