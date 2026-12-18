import { io } from "next/cache"
import Link from "next/link"

import { PageHeader } from "@/components/clinic/fields"
import { buttonVariants } from "@/components/ui/button"
import { ProfitChart } from "@/components/tracker/profit-chart"
import { getCurrentUser } from "@/lib/auth"
import { clinicClock } from "@/lib/clock"
import { formatDay, money } from "@/lib/format"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getTracker } from "@/lib/tracker"
import { cn } from "@/lib/utils"

export const metadata = { title: "Dashboard" }

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  if (!isSupabaseConfigured()) return null
  await io()
  const params = await searchParams
  const raw = Array.isArray(params.range) ? params.range[0] : params.range
  const days = raw === "30" ? 30 : 7
  const clock = await clinicClock()
  const [user, tracker] = await Promise.all([getCurrentUser(), getTracker(clock, days)])
  const greeting = user.name.trim() || "there"

  const cards = [
    { label: "Total stock value", value: money(tracker.stockValue), hint: "Purchase price times quantity on hand" },
    { label: "Today's profit / loss", value: money(tracker.todayProfit), hint: formatDay(clock.today) },
    { label: "Low stock", value: String(tracker.lowStock.length), hint: tracker.lowStock.length === 1 ? "Medicine to restock" : "Medicines to restock" },
  ]

  return (
    <div>
      <PageHeader title={`Welcome back, ${greeting}`} description="Stock value, today's result, and profit or loss for the last 7 or 30 days.">
        <Link href="/sales?sell=1" className={cn(buttonVariants(), "h-10 px-4")}>
          Record a sale
        </Link>
      </PageHeader>

      <section className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-card px-5 py-4 shadow-[var(--shadow-neo)]">
        <div>
          <p className="text-sm text-muted-foreground">Signed in</p>
          <p className="mt-1 text-lg">{greeting}</p>
          {user.email && user.email !== greeting ? <p className="text-sm text-muted-foreground">{user.email}</p> : null}
        </div>
        <p className="rounded-full bg-secondary px-3 py-1 text-sm capitalize">{user.role}</p>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <section key={card.label} className="rounded-3xl px-5 py-5 shadow-[var(--shadow-neo)]">
            <p className="text-sm">{card.label}</p>
            <p className="mt-2 text-3xl tracking-wide">{card.value}</p>
            <p className="mt-2 text-sm">{card.hint}</p>
          </section>
        ))}
      </div>

      <section className="mt-4 rounded-3xl p-5 shadow-[var(--shadow-neo)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg tracking-wide">Daily profit / loss</h2>
          <div className="flex gap-2">
            <Link href="/dashboard?range=7" className={cn(buttonVariants({ variant: days === 7 ? "default" : "outline", size: "sm" }))}>
              7 days
            </Link>
            <Link href="/dashboard?range=30" className={cn(buttonVariants({ variant: days === 30 ? "default" : "outline", size: "sm" }))}>
              30 days
            </Link>
          </div>
        </div>
        <div className="mt-4">
          <ProfitChart points={tracker.points} />
        </div>
      </section>

      <section className="mt-4 rounded-3xl p-5 shadow-[var(--shadow-neo)]">
        <h2 className="text-lg tracking-wide">Low stock</h2>
        <div className="mt-4 grid gap-3">
          {tracker.lowStock.length === 0 ? (
            <p className="text-sm">Every medicine is above its low-stock level.</p>
          ) : (
            tracker.lowStock.map((medicine) => (
              <div key={medicine.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#ff9f0a]/15 px-4 py-3 ring-1 ring-[#ff9f0a]/50">
                <p>{medicine.name}</p>
                <p className="text-sm">{medicine.quantity} in stock{medicine.expiryDate ? ` · Exp ${formatDay(medicine.expiryDate)}` : ""}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
