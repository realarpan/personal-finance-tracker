-- Carry forward unused monthly budget allowance
alter table public.budgets
  add column if not exists carryover_amount numeric(14,2) not null default 0
  check (carryover_amount >= 0);
