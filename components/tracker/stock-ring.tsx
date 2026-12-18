import Link from "next/link"

import { Price } from "@/components/clinic/price"
import { STOCK_VALUE_WARNING, stockValueIsLow } from "@/lib/stock-warning"
import { cn } from "@/lib/utils"

type StockAxis = {
  name: string
  cost: number
  sell: number
}

const stockColor = "#f5a623"

export function StockRing({
  cost,
  sell,
  axes = [],
  large = false,
  sellHref,
  stockHref,
}: {
  cost: number
  sell: number
  axes?: StockAxis[]
  large?: boolean
  sellHref?: string
  stockHref?: string
}) {
  const safeCost = Math.max(cost, 0)
  const safeSell = Math.max(sell, 0)
  const stockLow = stockValueIsLow(safeCost)
  const amountColor = stockLow ? "#ff9f0a" : stockColor
  const peak = Math.max(1, ...axes.flatMap((axis) => [axis.sell, axis.cost]))

  return (
    <div className={cn("grid", large ? "gap-8" : "gap-3")}>
      <div className={cn("flex flex-wrap", large ? "gap-8" : "gap-4")}>
        <div>
          <Amount href={sellHref}>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-[var(--chart-1)]" />
              Sell
            </p>
          </Amount>
          <Price value={safeSell} href={sellHref} className={large ? "text-2xl" : "text-sm"} />
          {large ? <p className="mt-1 text-xs text-muted-foreground">What the stock would sell for</p> : null}
        </div>
        <div>
          <Amount href={stockHref}>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-2 rounded-full" style={{ backgroundColor: amountColor }} />
              Available stock
            </p>
          </Amount>
          <Price value={safeCost} href={stockHref} className={large ? "text-2xl" : "text-sm"} style={{ color: amountColor }} />
          {large ? <p className="mt-1 text-xs text-muted-foreground">What the stock on the shelf cost</p> : null}
          {stockLow ? <p className="mt-1 text-xs text-[#c93400] dark:text-[#ffb340]">Under {STOCK_VALUE_WARNING}</p> : null}
        </div>
      </div>

      {large ? (
        axes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No medicines on the shelf yet.</p>
        ) : (
          <ul className="grid gap-5" aria-label="Selling price and stock cost for each medicine">
            {axes.map((axis, index) => (
              <li key={`${axis.name}-${index}`}>
                <p className="text-sm">{axis.name}</p>
                <div className="mt-2 grid gap-1.5">
                  <Bar label="Sell" value={axis.sell} peak={peak} className="bg-primary" href={sellHref} />
                  <Bar label="Stock" value={axis.cost} peak={peak} className="bg-[#f5a623]" href={stockHref} />
                </div>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  )
}

function Bar({
  label,
  value,
  peak,
  className,
  href,
}: {
  label: string
  value: number
  peak: number
  className: string
  href?: string
}) {
  const width = value <= 0 ? 0 : Math.max(6, (value / peak) * 100)
  return (
    <div className="flex items-center gap-3">
      <span className="w-12 shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
        <span className={cn("block h-full rounded-full", className)} style={{ width: `${width}%` }} />
      </span>
      <Price value={value} href={href} className="text-sm" />
    </div>
  )
}

function Amount({ href, className, children }: { href?: string; className?: string; children: React.ReactNode }) {
  if (!href) return <div className={className}>{children}</div>
  return (
    <Link href={href} className={cn("block rounded-xl outline-none transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:ring-primary", className)}>
      {children}
    </Link>
  )
}
