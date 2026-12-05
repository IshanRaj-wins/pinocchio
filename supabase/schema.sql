-- Pinocchio Public Register (docs/ARCHITECTURE.md section F).
-- Run once: Supabase dashboard -> SQL Editor -> New query -> paste this file -> Run.

create table public.register (
  seq           bigserial primary key,
  seal_id       text not null unique,
  payload_hash  text not null check (payload_hash ~ '^[0-9a-f]{64}$'),
  kid           text not null,
  issued_at     timestamptz not null,
  prev_hash     text not null unique check (prev_hash ~ '^[0-9a-f]{64}$'),
  entry_hash    text not null unique check (entry_hash ~ '^[0-9a-f]{64}$'),
  revoked_at    timestamptz,
  revoke_reason text
);

alter table public.register enable row level security;
revoke all on public.register from anon, authenticated;
revoke all on sequence public.register_seq_seq from anon, authenticated;
grant select, update on public.register to service_role;

-- Certificate number, taken before signing because the id is part of the signed payload.
create sequence public.seal_no;
revoke all on sequence public.seal_no from anon, authenticated;

create function public.next_seal_no() returns bigint
language sql security definer set search_path = public
as $$ select nextval('public.seal_no') $$;

-- issued_at is hashed as UTC with milliseconds, the same string as JavaScript's Date.toISOString().
create function public.append_entry(p_seal_id text, p_payload_hash text, p_kid text, p_issued_at timestamptz)
returns public.register
language plpgsql security definer set search_path = public
as $$
declare
  v_prev   text;
  v_issued timestamptz := date_trunc('milliseconds', p_issued_at);
  v_row    public.register;
begin
  -- One writer at a time. Locking only the head row would let two waiting writers fork the chain.
  perform pg_advisory_xact_lock(hashtext('pinocchio.register'));

  select entry_hash into v_prev from public.register order by seq desc limit 1;
  v_prev := coalesce(v_prev, repeat('0', 64));

  insert into public.register (seal_id, payload_hash, kid, issued_at, prev_hash, entry_hash)
  values (
    p_seal_id, p_payload_hash, p_kid, v_issued, v_prev,
    encode(sha256(convert_to(
      'PINOCCHIO-REG1' || v_prev || p_seal_id || p_payload_hash
        || to_char(v_issued at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'UTF8')), 'hex')
  )
  returning * into v_row;

  return v_row;
end $$;

revoke all on function public.next_seal_no() from public, anon, authenticated;
revoke all on function public.append_entry(text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.next_seal_no() to service_role;
grant execute on function public.append_entry(text, text, text, timestamptz) to service_role;

create function public.register_guard() returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE'
     and old.revoked_at is null
     and new.revoked_at is not null
     and to_jsonb(new) - 'revoked_at' - 'revoke_reason' = to_jsonb(old) - 'revoked_at' - 'revoke_reason'
  then
    return new;
  end if;
  raise exception 'register is append-only: only a first revocation is allowed';
end $$;

create trigger register_no_rewrite before update or delete on public.register
  for each row execute function public.register_guard();
create trigger register_no_truncate before truncate on public.register
  for each statement execute function public.register_guard();
