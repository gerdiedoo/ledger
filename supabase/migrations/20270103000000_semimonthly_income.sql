-- Allow semi-monthly (twice a month, e.g. 15th & 30th) recurring schedules
-- Run this only if you already ran 20270102000000_recurring_and_loans.sql before this update.

alter table public.recurring_transactions
  drop constraint if exists recurring_transactions_frequency_check;

alter table public.recurring_transactions
  add constraint recurring_transactions_frequency_check
  check (frequency in ('weekly', 'biweekly', 'semimonthly', 'monthly', 'yearly'));
