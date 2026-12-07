-- Run in the SQL editor of your own Supabase project.
create table public.fittrack_backups (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (pg_column_size(payload) <= 20971520),
  updated_at timestamptz not null default now()
);
alter table public.fittrack_backups enable row level security;
create policy "Users read their own backup" on public.fittrack_backups for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Users create their own backup" on public.fittrack_backups for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Users update their own backup" on public.fittrack_backups for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Users delete their own backup" on public.fittrack_backups for delete to authenticated using ((select auth.uid()) = owner_id);
