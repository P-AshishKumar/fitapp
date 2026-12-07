# Optional Supabase synchronization

FitTrack runs entirely on IndexedDB. The shipped application does not initialize a Supabase client, require environment variables, authenticate users, or send fitness data to a server. The Settings screen reports cloud synchronization as off.

`src/lib/sync/index.ts` defines a future adapter boundary. This is architecture preparation, not a working synchronization feature.

## Before implementing synchronization

1. Add an explicit consent screen, optional authentication, a disconnect action and server-side account deletion.
2. Keep local workout logging independent of network availability. Synchronization must queue after successful local writes.
3. Give pelvic floor records a separate, default-off consent. Never send them as an incidental part of another entity or backup.
4. Create migrations and row-level security policies before adding credentials. Expose only the project's publishable key to the browser. Never put service-role secrets in `NEXT_PUBLIC_*` variables.
5. Validate server payloads and enforce record ownership, size limits and optimistic revisions in Next.js route handlers or secure Supabase RPCs.
6. Define a conflict UI for independently edited routines. Completed workout snapshots should be immutable; never silently rewrite historical workouts.

## Example PostgreSQL starting point

This migration is a proposed storage contract. It is not executed by this application. Review it for your deployment and add application-specific validation before use.

```sql
create table public.fitness_sync_documents (
  owner_id uuid not null references auth.users(id) on delete cascade,
  local_id text not null,
  kind text not null check (kind in (
    'profile','settings','exercise','animation','routine','session',
    'measurement','mobility-routine','mobility-session',
    'recovery-session','pelvic-session','schedule'
  )),
  revision bigint not null default 1 check (revision > 0),
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (owner_id, kind, local_id)
);

alter table public.fitness_sync_documents enable row level security;

create policy "Owners read their own fitness documents"
  on public.fitness_sync_documents for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners create their own fitness documents"
  on public.fitness_sync_documents for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners update their own fitness documents"
  on public.fitness_sync_documents for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners delete their own fitness documents"
  on public.fitness_sync_documents for delete to authenticated
  using ((select auth.uid()) = owner_id);

create index fitness_sync_documents_owner_updated
  on public.fitness_sync_documents (owner_id, updated_at, local_id);
```

Use a transactional RPC for compare-and-swap writes (`expected_revision`), server-authoritative revision increments, update timestamps, and soft-delete tombstones. Do not rely on client clocks for conflict resolution. Use a stable server cursor rather than timestamps alone when paginating changes. A server-side session validator must reject mutation of already completed session payloads.

Animation rights are a separate concern: cloud access does not authorize redistribution, persistent caching, or media uploads. Sync reviewed animation identifiers and metadata only when licensed, and serve licensed bytes through the provider's approved delivery mechanism.

## Future environment variables

A future opt-in implementation may use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. No variables are read today. Keep all server-only secrets in the host's encrypted environment settings and out of source control.

Test two users against the database and verify that each is unable to read, update or delete the other's records. Test offline edits, duplicate retries, concurrent revisions, consent revocation, and account deletion before enabling the feature.
