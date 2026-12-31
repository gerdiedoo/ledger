# Ledger — Personal Finance & Goals Tracker

A minimal, full-stack web app for tracking monthly income, expenses, savings rate, and monthly/yearly goals. Built with **Next.js (App Router)**, **Supabase** (Auth + Postgres + RLS), **Tailwind CSS v4**, **Recharts**, and **TypeScript**.

## Features

- **Authentication (`/login`, `/register`, `/auth/callback`):** Email/password auth powered by `@supabase/ssr` with cookie-based session refresh in `src/middleware.ts` and server-side route protection.
- **Dashboard (`/dashboard`):** Month/year switcher, KPI cards (Income, Expenses, Net Balance, Goal Completion %), quick-add modals for transactions and goals, recent transactions with edit/delete, and active goals snapshot.
- **Transactions (`/transactions`):** Full CRUD via Server Actions with `revalidatePath`, filters for type, category, month (or all months), and debounced keyword search. Responsive table on desktop, stacked cards on mobile.
- **Savings (`/savings`):** Create and manage multiple savings funds, each with its own balance, optional target and interest rate, deposit/withdrawal history, and optional scheduled auto-save deposits.
- **Notes (`/notes`):** Create, edit, and delete notes, with optional dates to put reminders on the calendar.
- **Tasks (`/tasks`):** Manage a to-do list with optional due dates, completion tracking, and overdue indicators.
- **Calendar (`/calendar`):** Month view combining scheduled events, open task due dates, and dated notes; create and manage calendar events.
- **Goals (`/goals`):** Monthly and yearly tabs, financial targets and personal milestones, progress bars, quick `+` increments, manual progress update modal, and automatic `completed_at` tracking.
- **Analytics (`/analytics`):** Monthly Income vs. Expenses bar chart, Expense breakdown donut chart with percentages, Net Savings Rate area trend, and Goal completion summary across timeframes and types.
- **Design & Accessibility:** Crisp `1px` borders, `tabular-nums`, single restrained indigo accent, light/dark mode toggle (no flash), desktop sidebar + mobile bottom nav bar.

## Tech Stack

- **Framework:** Next.js 15 (App Router, Server Components, Server Actions)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS v4 + Lucide React
- **Charts:** Recharts 2.15 (with React 19 `react-is` override)
- **Backend:** Supabase Auth + Postgres with Row Level Security (RLS)
- **Validation:** Zod
- **Hosting:** Vercel

## Project Structure

```text
├── supabase/
│   └── migrations/
│       ├── 20270101000000_init_finance_goals.sql
│       ├── 20270102000000_recurring_and_loans.sql
│       ├── 20270103000000_semimonthly_income.sql
│       ├── 20270104000000_savings.sql
│       └── 20270105000000_notes_tasks_calendar.sql
├── src/
│   ├── app/
│   │   ├── (auth)/             # /login, /register
│   │   ├── (app)/              # Protected dashboard and finance feature routes
│   │   ├── actions/            # Server Actions (auth, transactions, goals, savings, etc.)
│   │   └── auth/callback/      # PKCE code exchange handler
│   ├── components/             # UI primitives, layout shell, modals, feature views
│   ├── lib/
│   │   ├── supabase/           # client.ts, server.ts, middleware.ts, env.ts
│   │   ├── constants.ts
│   │   ├── queries.ts
│   │   ├── utils.ts
│   │   └── validation.ts
│   ├── types/database.ts       # Strict Supabase Database types
│   └── middleware.ts           # Cookie refresh & route protection
├── .env.example
└── next.config.ts
```

## 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard, paste the contents of [`supabase/migrations/20270101000000_init_finance_goals.sql`](supabase/migrations/20270101000000_init_finance_goals.sql), and run it.
   - Or push via the Supabase CLI:
     ```bash
     supabase link --project-ref <your-project-ref>
     supabase db push
     ```
   This creates:
   - `public.transactions` with index `(user_id, occurred_on desc)` and strict RLS policies for `SELECT`, `INSERT`, `UPDATE`, `DELETE` where `auth.uid() = user_id`.
   - `public.goals` with index `(user_id, period, target_period)` and strict RLS policies for `SELECT`, `INSERT`, `UPDATE`, `DELETE` where `auth.uid() = user_id`.
3. In **Project Settings → API Keys**, copy:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **Publishable key** (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) — never expose your secret/`service_role` key.

4. Run the remaining migrations in `supabase/migrations/` in filename order to enable recurring transactions, loans, semimonthly schedules, savings funds, notes, tasks, and calendar events.

## 2. Configure Auth Redirect URLs

In your Supabase dashboard under **Authentication → URL Configuration**:

- **Site URL:**
  - Production: `https://your-domain.vercel.app` (or `http://localhost:3000` during local dev)
- **Additional Redirect URLs:**
  ```text
  http://localhost:3000/auth/callback
  https://your-domain.vercel.app/auth/callback
  https://*-your-vercel-team.vercel.app/auth/callback
  ```
  Replace `your-domain` and `your-vercel-team` with your actual Vercel project and team slugs so both production and preview deployments complete email confirmation / OAuth callbacks cleanly.

- **Optional (cross-device email confirmation):** Under **Authentication → Emails → Confirm signup**, change the confirmation link to use `token_hash` so links work even when opened in a different browser or device than where you signed up:
  ```html
  <a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/dashboard">Confirm your email</a>
  ```

## 3. Local Development

Requires **Node.js 18.18+** (Node 20 LTS or 22 LTS recommended).

```bash
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

npm install
npm run dev
```

Visit `http://localhost:3000`.

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
```

## 4. Deploy to Vercel

1. Push this directory (`tracker/`) to a GitHub repository.
2. Import the repository in [vercel.com/new](https://vercel.com/new).
   - If `tracker/` is inside a larger monorepo, set **Root Directory** to `tracker`.
3. Add the following **Environment Variables** for **Production**, **Preview**, and **Development**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. Deploy. Update your Supabase Auth **Site URL** and **Redirect URLs** with the assigned Vercel URL.
