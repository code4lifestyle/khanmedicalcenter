"use client"

import { TriangleAlert } from "lucide-react"
import { useEffect } from "react"
import { toast } from "sonner"

import type { LowStockItem } from "@/lib/tracker"

const storageKey = "km-low-stock"

export function LowStockNotice({ items }: { items: LowStockItem[] }) {
  const key = items.map((item) => `${item.id}:${item.quantity}`).join("|")

  useEffect(() => {
    if (!key) {
      sessionStorage.removeItem(storageKey)
      return
    }
    if (sessionStorage.getItem(storageKey) === key) return
    sessionStorage.setItem(storageKey, key)
    toast.warning(warningText(items), { duration: 8000 })
  }, [key, items])

  if (items.length === 0) return null

  const shown = items.slice(0, 3)
  const extra = items.length - shown.length

  return (
    <div role="alert" className="no-print border-b border-[#ff9f0a]/40 bg-[#ff9f0a]/15 px-4 py-3 text-sm md:px-8">
      <div className="flex items-start gap-3">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#c93400] dark:text-[#ffb340]" />
        <div>
          <p>Low stock warning</p>
          <p className="mt-1 text-muted-foreground">
            {shown.map((item) => `${item.name} (${item.quantity} left)`).join(", ")}
            {extra > 0 ? `, and ${extra} more` : ""}. Restock before the next sale.
          </p>
        </div>
      </div>
    </div>
  )
}

function warningText(items: LowStockItem[]) {
  if (items.length === 1) return `${items[0].name} is low on stock: ${items[0].quantity} left.`
  return `${items.length} medicines are low on stock.`
}
