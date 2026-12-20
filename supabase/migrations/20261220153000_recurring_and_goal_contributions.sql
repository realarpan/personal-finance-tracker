-- FinTrack recurring transactions and savings contribution history
create table if not exists public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric(14,2) not null check (amount > 0),
  type text not null check (type in ('income','expense')),
  category text not null,
  payment_method text not null default 'Other',
  note text not null default '',
  frequency text not null check (frequency in ('weekly','monthly','yearly')),
  next_due date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recurring_transactions_user_due_idx
  on public.recurring_transactions(user_id, next_due) where is_active = true;
create table if not exists public.savings_goal_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  note text not null default '',
  contributed_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists savings_goal_contributions_user_date_idx
  on public.savings_goal_contributions(user_id, contributed_on desc);
create index if not exists savings_goal_contributions_goal_idx
  on public.savings_goal_contributions(goal_id, contributed_on desc);
alter table public.recurring_transactions enable row level security;
alter table public.savings_goal_contributions enable row level security;
drop policy if exists "Users manage own recurring transactions" on public.recurring_transactions;
create policy "Users manage own recurring transactions" on public.recurring_transactions
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own goal contributions" on public.savings_goal_contributions;
create policy "Users manage own goal contributions" on public.savings_goal_contributions
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.recurring_transactions, public.savings_goal_contributions to authenticated;
drop trigger if exists recurring_transactions_updated_at on public.recurring_transactions;
create trigger recurring_transactions_updated_at before update on public.recurring_transactions
  for each row execute function public.set_updated_at();