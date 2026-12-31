-- Ledger: Recurring Transactions (auto-charges / scheduled entries) & Loans
-- Run this migration in Supabase Dashboard -> SQL Editor (or via supabase db push).

-- Ensure schema & existing table privileges are granted to authenticated users
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;
grant select, insert, update, delete on table public.goals to authenticated;

-- Default new financial goals to Philippine Peso (PHP)
alter table public.goals alter column unit set default 'PHP';

-- ---------------------------------------------------------------------------
-- 1. Recurring Transactions
-- ---------------------------------------------------------------------------
create table if not exists public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null check (char_length(trim(category)) > 0),
  description text not null check (char_length(trim(description)) > 0),
  notes text,
  frequency text not null check (frequency in ('weekly', 'biweekly', 'semimonthly', 'monthly', 'yearly')),
  start_date date not null,
  next_run_date date not null,
  end_date date,
  anchor_day int check (anchor_day is null or (anchor_day >= 1 and anchor_day <= 31)),
  active boolean not null default true,
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

create index if not exists recurring_transactions_user_active_next_idx
  on public.recurring_transactions (user_id, active, next_run_date asc);

alter table public.recurring_transactions enable row level security;

drop policy if exists "Users can view their own recurring transactions" on public.recurring_transactions;
create policy "Users can view their own recurring transactions"
  on public.recurring_transactions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own recurring transactions" on public.recurring_transactions;
create policy "Users can insert their own recurring transactions"
  on public.recurring_transactions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own recurring transactions" on public.recurring_transactions;
create policy "Users can update their own recurring transactions"
  on public.recurring_transactions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own recurring transactions" on public.recurring_transactions;
create policy "Users can delete their own recurring transactions"
  on public.recurring_transactions
  for delete
  to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on table public.recurring_transactions to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Loans
-- ---------------------------------------------------------------------------
create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  lender text,
  principal_amount numeric(12, 2) not null check (principal_amount > 0),
  current_balance numeric(12, 2) not null check (current_balance >= 0),
  interest_rate numeric(5, 2) not null default 0 check (interest_rate >= 0 and interest_rate <= 100),
  monthly_payment numeric(12, 2) not null check (monthly_payment > 0),
  due_day int not null check (due_day >= 1 and due_day <= 31),
  next_payment_date date not null,
  auto_pay boolean not null default false,
  category text not null default 'Debt & Loans' check (char_length(trim(category)) > 0),
  status text not null default 'active' check (status in ('active', 'paid_off')),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists loans_user_status_next_idx
  on public.loans (user_id, status, next_payment_date asc);

alter table public.loans enable row level security;

drop policy if exists "Users can view their own loans" on public.loans;
create policy "Users can view their own loans"
  on public.loans
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own loans" on public.loans;
create policy "Users can insert their own loans"
  on public.loans
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own loans" on public.loans;
create policy "Users can update their own loans"
  on public.loans
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own loans" on public.loans;
create policy "Users can delete their own loans"
  on public.loans
  for delete
  to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on table public.loans to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Link auto-posted entries back to recurring rules / loans (idempotent)
-- ---------------------------------------------------------------------------
alter table public.transactions
  add column if not exists recurring_id uuid references public.recurring_transactions(id) on delete set null;

alter table public.transactions
  add column if not exists loan_id uuid references public.loans(id) on delete set null;

alter table public.transactions
  add column if not exists is_auto boolean not null default false;

create unique index if not exists transactions_recurring_auto_unique_idx
  on public.transactions (recurring_id, occurred_on)
  where recurring_id is not null and is_auto = true;

create unique index if not exists transactions_loan_auto_unique_idx
  on public.transactions (loan_id, occurred_on)
  where loan_id is not null and is_auto = true;
