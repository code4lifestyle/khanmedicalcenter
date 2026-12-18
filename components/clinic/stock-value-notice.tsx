"use client"

import { TriangleAlert } from "lucide-react"
import { useEffect } from "react"
import { toast } from "sonner"

import { Price } from "@/components/clinic/price"
import { money } from "@/lib/format"
import { STOCK_VALUE_WARNING, stockValueIsLow } from "@/lib/stock-warning"

const storageKey = "km-stock-value"

export function StockValueNotice({ value }: { value: number }) {
  const low = stockValueIsLow(value)

  useEffect(() => {
    if (!low) {
      sessionStorage.removeItem(storageKey)
      return
    }
    const mark = String(value)
    if (sessionStorage.getItem(storageKey) === mark) return
    sessionStorage.setItem(storageKey, mark)
    toast.warning(`Available stock is ${money(value)}, under ${STOCK_VALUE_WARNING}.`, { duration: 8000 })
  }, [low, value])

  if (!low) return null

  return (
    <div role="alert" className="no-print border-b border-[#ff9f0a]/40 bg-[#ff9f0a]/15 px-4 py-3 text-sm md:px-8">
      <div className="flex items-start gap-3">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#c93400] dark:text-[#ffb340]" />
        <div>
          <p>Stock value warning</p>
          <p className="mt-1 text-muted-foreground">
            Available stock is <Price value={value} />, under {STOCK_VALUE_WARNING}. Restock before the next sale.
          </p>
        </div>
      </div>
    </div>
  )
}
