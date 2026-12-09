# FinTrack — Personal Finance

A private, responsive personal finance workspace built with Next.js, Supabase and Vercel.

## Product
- Secure email sign-up and sign-in with Supabase Auth
- Personal dashboard with monthly income, expenses, net cash flow and savings rate
- Six-month income vs expense chart and category breakdown
- Transaction ledger with search, filters, delete and CSV export
- Monthly category budgets with live spend tracking
- Savings goals with contributions and progress
- Responsive Apple-inspired soft-glass interface with motion and reduced-motion support

## Stack
- Next.js + React + TypeScript
- Supabase Auth + PostgreSQL + Row Level Security
- Recharts, Framer Motion, Lucide
- Vercel Git deployments

## Environment
Set these variables in Vercel for Production, Preview and Development:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase publishable key)

Database schema and per-user Row Level Security policies are managed in Supabase.

## Deploy
The repository is connected to Vercel. Pushes to `main` trigger deployments.

## Diagram
[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/realarpan/personal-finance-tracker?utm_source=readme&utm_medium=badge)
