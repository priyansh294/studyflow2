# StudyFlow 2.0 — Monthly Tracker Dashboard

A responsive, accessible monthly habit & study tracker built from the **StudyFlow 2.0 SRS (Draft 1)**.

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4
- **Backend / Auth**: Supabase (Auth + Postgres with Row Level Security)
- **Automatic Local Demo Mode**: Runs seamlessly in `localStorage` with sample data when Supabase env vars aren't configured
- **Testing**: Vitest (calculation rules verified against hand-checked sample month)
- **Hosting**: Vercel (`vercel.json` SPA rewrites included)

## Getting Started

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## Connecting Supabase (Production Mode)

1. Create a Supabase project and open the **SQL Editor**.
2. Run [`supabase/migrations/0001_studyflow_v2.sql`](supabase/migrations/0001_studyflow_v2.sql) to create:
   - `habits`, `habit_logs` (unique `(habit_id, log_date)` + composite FK ensuring owner match), `period_tasks`, `daily_checkins` (private), `reflections` (private), `study_sessions`
   - Full Row Level Security policies on every table (`auth.uid() = user_id`)
   - `get_monthly_tracker_payload` security-invoker RPC
3. Verify tenant isolation by running [`supabase/rls_isolation_check.sql`](supabase/rls_isolation_check.sql) (runs inside a transaction and rolls back).
4. Copy `.env.example` to `.env` and fill in:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```
5. Restart `npm run dev`. Click **Account** to sign up, sign in, reset your password, or change your password via Supabase Auth.

## StudyFlow v1.0 Focus Mode Integration (FR-15)
Write daily study totals to `public.study_sessions` or emit updates from existing Focus Mode / Progress pages using `emitFocusSessionUpdate()` from `src/data/focusHoursAdapter.ts`.

## Requirements Coverage
- **FR-01 – FR-08 (Must)**: CRUD/reorder/archive habits, Monday-start ISO week-grouped monthly grid with soft week tints, optimistic one-tap ticking with error rollback, locked future dates, goal/done/%/streak columns, Daily/Weekly/Monthly rings, daily completion bar chart, month switcher.
- **FR-09 – FR-13, FR-15 – FR-16 (Should)**: Weekly & monthly checklists, private daily mood (1–5) & sleep hours with delete, mood distribution & sleep trend charts, monthly reflection notes, top 4 habits, Focus Mode study hours row & modal, Study Habit Template empty state.
- **FR-14 & FR-17 (Could)**: 7-stage botanical SVG plant graphic driven by monthly completion, UTF-8 CSV export with opt-in toggle for private mood & sleep rows.
- **Mobile & Accessibility**: Opens on the **Today** tab on phones (`360px+`) with large tick buttons; **Grid** tab keeps habit names sticky while dates scroll sideways; WCAG 2.1 AA contrast, keyboard navigation, ARIA labels, skip link, and non-color cues.
