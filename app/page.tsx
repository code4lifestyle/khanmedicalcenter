import { ChartColumn, HeartPulse, Pill, Receipt } from "lucide-react"
import Link from "next/link"

import { BrandMark, brandName } from "@/components/brand/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const features = [
  {
    title: "Medicine stock",
    description: "Name, purchase price, selling price, quantity, and an optional expiry date.",
    icon: Pill,
  },
  {
    title: "Record a sale",
    description: "Sell from stock and store the profit from that sale.",
    icon: Receipt,
  },
  {
    title: "Today's result",
    description: "See stock value, today's profit or loss, and what is running low.",
    icon: HeartPulse,
  },
  {
    title: "7 and 30 day chart",
    description: "A daily profit and loss chart for the last week or month.",
    icon: ChartColumn,
  },
]

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-6xl flex-col px-4 py-6 md:px-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandMark className="size-10" />
          <div>
            <p>{brandName}</p>
            <p className="text-xs">Inventory and profit</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            Sign in
          </Link>
          <Link href="/dashboard" className={buttonVariants()}>
            Open desk
          </Link>
        </div>
      </header>

      <section className="grid flex-1 items-center gap-8 py-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-sm">Medicine inventory</p>
          <h1 className="mt-3 max-w-xl text-4xl tracking-wide md:text-5xl">
            Stock, sales, and daily profit in one place.
          </h1>
          <p className="mt-4 max-w-xl text-base md:text-lg">
            Add medicines, record a sale, and see stock value, low stock, and profit or loss for the last 7 or 30 days.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login" className={`${buttonVariants()} h-10 px-4`}>
              Sign in to the desk
            </Link>
            <Link href="/dashboard" className={`${buttonVariants({ variant: "outline" })} h-10 px-4`}>
              Go to dashboard
            </Link>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {features.map((feature) => {
            const Icon = feature.icon
            return (
              <Card key={feature.title} className="glass-panel">
                <CardHeader>
                  <span className="mb-2 flex size-9 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="size-4" />
                  </span>
                  <CardTitle>{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            )
          })}
        </div>
      </section>
    </main>
  )
}
