# Khan Medical

Pharmacy desk for medicines, treatment materials, patients, and invoices. Built with Next.js, Tailwind CSS, shadcn/ui, and Supabase.

## Setup

1. Create a Supabase project.
2. In the SQL editor, run [`supabase/schema.sql`](supabase/schema.sql), then [`supabase/seed.sql`](supabase/seed.sql).
3. Copy `.env.example` to `.env.local` and set:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

4. For local testing, turn off email confirmation in Supabase Auth, or confirm the message before signing in.
5. Start the app:

```bash
npm install
npm run dev
```

The first account that signs up becomes the admin. Later accounts are staff. Admins can delete records. Staff can add and edit inventory, patients, and bills.

Promote another admin in the SQL editor:

```sql
update public.profiles set role = 'admin' where id = '<user-uuid>';
```

## What it does

- Dashboard with medicine count, low stock, today's sales, patients, recent bills, and alerts
- Medicine and treatment-material inventory, with search, filters, pagination, and stock adjustments
- Patients and their purchase history
- Bills that calculate totals and deduct stock in one database transaction
- Paid / unpaid status, printable invoices, and CSV exports for sales and stock
- Light and dark mode

Dates on the dashboard and reports use Asia/Karachi.

## Deploy

Import the project into Vercel and set the same two environment variables. Run the SQL files in Supabase before the first sign-in.
# khanmedicalcenter
