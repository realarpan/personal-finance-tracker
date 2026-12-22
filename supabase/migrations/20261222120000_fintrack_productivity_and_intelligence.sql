-- FinTrack productivity and intelligence features
alter table public.transactions
  add column if not exists tags text[] not null default '{}'::text[];
alter table public.budgets
  add column if not exists rollover_enabled boolean not null default false;
create table if not exists public.notification_states (
  user_id uuid not null references auth.users(id) on delete cascade,
  notification_key text not null,
  read_at timestamptz,
  archived_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, notification_key)
);
alter table public.notification_states enable row level security;
drop policy if exists "Users manage their own notification states" on public.notification_states;
create policy "Users manage their own notification states"
  on public.notification_states for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.notification_states to authenticated;
create index if not exists notification_states_user_updated_idx
  on public.notification_states(user_id, updated_at desc);
