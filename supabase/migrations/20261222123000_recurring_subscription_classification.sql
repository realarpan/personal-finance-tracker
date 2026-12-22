-- Classify recurring schedules for subscription tracking
alter table public.recurring_transactions
  add column if not exists kind text not null default 'recurring'
  check (kind in ('recurring','subscription'));
