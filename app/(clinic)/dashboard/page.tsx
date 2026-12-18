import { io } from "next/cache"
import Link from "next/link"

import { Price } from "@/components/clinic/price"
import { SellCandles } from "@/components/tracker/sell-candles"
import { StockRing } from "@/components/tracker/stock-ring"
import { clinicClock } from "@/lib/clock"
import { formatDay, roundMoney } from "@/lib/format"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getTracker, stockPrices } from "@/lib/tracker"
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
  const ranges = [
    { id: "1", days: 1, label: "1 day", caption: "Today. One candle." },
    { id: "2", days: 2, label: "2 days", caption: "Starting today, for 2 days." },
    { id: "7", days: 7, label: "1 week", caption: "Starting today, for 7 days." },
    { id: "30", days: 30, label: "1 month", caption: "Starting today, for 30 days." },
    { id: "365", days: 365, label: "1 year", caption: "Starting this month, for 12 months." },
  ]
  const selected = ranges.find((range) => range.id === raw) ?? ranges[2]
  const clock = await clinicClock()
  const tracker = await getTracker(clock, selected.days)
  const shelf = stockPrices(tracker.medicines)
  const sold = roundMoney(tracker.candles.reduce((sum, candle) => sum + candle.total, 0))
  const lowCount = tracker.lowStock.length

  return (
    <div className="grid gap-5">
      <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.6fr)_18rem]">
        <section className="rounded-3xl bg-card p-6 sm:p-8">
          <p className="text-sm text-muted-foreground">Inventory</p>
          <h1 className="mt-1 text-3xl tracking-wide">Shelf value</h1>
          <div className="mt-8">
            <StockRing cost={shelf.cost} sell={shelf.sell} axes={shelf.axes} large sellHref="/sales" stockHref="/medicines" />
          </div>
        </section>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <section className="flex flex-col justify-between rounded-3xl bg-card p-6">
            <p className="text-sm text-muted-foreground">Today</p>
            <Price value={tracker.todayProfit} wrapperClassName="mt-6" className={cn("text-4xl", tracker.todayProfit < 0 && "text-destructive")} />
            <p className="mt-2 text-sm text-muted-foreground">{formatDay(clock.today)}</p>
          </section>
          <Link
            href="#low-stock"
            className="flex flex-col justify-between rounded-3xl bg-card p-6 outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary"
          >
            <p className="text-sm text-muted-foreground">Low stock</p>
            <p className="mt-6 text-4xl tracking-wide">{lowCount}</p>
            <p className="mt-2 text-sm text-muted-foreground">{lowCount === 1 ? "Medicine to restock" : "Medicines to restock"}</p>
          </Link>
        </div>
      </div>

      <section className="rounded-3xl bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Selling</p>
            <Price value={sold} wrapperClassName="mt-1" className="text-3xl" />
            <p className="mt-1 text-sm text-muted-foreground">{selected.caption}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            {ranges.map((range) => (
              <Link
                key={range.id}
                href={`/dashboard?range=${range.id}`}
                className={cn("rounded-full px-3 py-1", selected.id === range.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}
              >
                {range.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="mt-4">
          <SellCandles candles={tracker.candles} monthly={selected.days === 365} />
        </div>
      </section>

      <section id="low-stock" className="rounded-3xl bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Restock</p>
            <h2 className="mt-1 text-2xl tracking-wide">Low stock</h2>
          </div>
          <Link href="/medicines" className="text-sm text-primary">
            Add medicine
          </Link>
        </div>
        {lowCount === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">Every medicine is above its low-stock level.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {tracker.lowStock.map((medicine) => (
              <li key={medicine.id}>
                <Link href="/medicines" className="flex items-center justify-between gap-4 py-4 outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <span>
                    <span className="block">{medicine.name}</span>
                    {medicine.expiryDate ? <span className="mt-1 block text-sm text-muted-foreground">Exp {formatDay(medicine.expiryDate)}</span> : null}
                  </span>
                  <span className="text-sm text-[#ff9f0a]">{medicine.quantity} left</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
