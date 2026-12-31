-- Ledger: Personal Finance & Goals Tracker
-- Initial schema and Row Level Security (RLS) policies

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Transactions
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null check (char_length(trim(category)) > 0),
  description text not null check (char_length(trim(description)) > 0),
  notes text,
  occurred_on date not null,
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_id_occurred_on_idx
  on public.transactions (user_id, occurred_on desc);

alter table public.transactions enable row level security;

create policy "Users can view their own transactions"
  on public.transactions
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own transactions"
  on public.transactions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own transactions"
  on public.transactions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own transactions"
  on public.transactions
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 2. Goals
-- ---------------------------------------------------------------------------
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  period text not null check (period in ('monthly', 'yearly')),
  kind text not null check (kind in ('financial', 'milestone')),
  title text not null check (char_length(trim(title)) > 0),
  target_value numeric(12, 2) not null check (target_value > 0),
  current_value numeric(12, 2) not null default 0 check (current_value >= 0),
  unit text not null default 'USD' check (char_length(trim(unit)) > 0),
  target_period text not null check (
    (period = 'monthly' and target_period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$')
    or (period = 'yearly' and target_period ~ '^[0-9]{4}$')
  ),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists goals_user_id_period_target_period_idx
  on public.goals (user_id, period, target_period);

alter table public.goals enable row level security;

create policy "Users can view their own goals"
  on public.goals
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own goals"
  on public.goals
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own goals"
  on public.goals
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own goals"
  on public.goals
  for delete
  to authenticated
  using (auth.uid() = user_id);
