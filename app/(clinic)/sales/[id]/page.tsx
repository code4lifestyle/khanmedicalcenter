import Link from "next/link"
import { notFound } from "next/navigation"

import { brandName } from "@/components/brand/logo"
import { Price } from "@/components/clinic/price"
import { buttonVariants } from "@/components/ui/button"
import { AutoPrint } from "@/components/tracker/auto-print"
import { formatWhen } from "@/lib/format"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getSale } from "@/lib/tracker"
import { cn } from "@/lib/utils"

export const metadata = { title: "Receipt" }

export default async function SaleReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  if (!isSupabaseConfigured()) return null
  const [{ id }, query] = await Promise.all([params, searchParams])
  const sale = await getSale(id)
  if (!sale) notFound()
  const print = (Array.isArray(query.print) ? query.print[0] : query.print) === "1"

  return (
    <div className="mx-auto grid w-full max-w-sm gap-4">
      <div className="no-print flex items-center justify-between gap-3">
        <Link href="/sales" className={cn(buttonVariants({ variant: "outline" }))}>
          New sale
        </Link>
        <AutoPrint enabled={print} />
      </div>
      <article className="receipt bg-white p-4 text-black shadow-[var(--shadow-neo)]">
        <p className="text-center text-base">{brandName}</p>
        <p className="mt-1 text-center text-xs">Cash receipt</p>
        <div className="my-3 border-t border-black" />
        <p className="text-xs">{sale.billNumber}</p>
        <p className="text-xs">{formatWhen(sale.soldAt)}</p>
        <div className="my-3 border-t border-black" />
        {sale.lines.map((line) => (
          <div key={line.id} className="mb-2 text-sm">
            <p>{line.name}</p>
            <p className="flex justify-between gap-3">
              <span className="inline-flex items-center gap-1">
                {line.quantity} × <Price value={line.unitPrice} />
              </span>
              <Price value={line.lineTotal} />
            </p>
          </div>
        ))}
        <div className="my-3 border-t border-black" />
        <p className="flex justify-between text-sm">
          <span>Total</span>
          <Price value={sale.total} />
        </p>
        <p className="mt-4 text-center text-xs">Thank you</p>
      </article>
    </div>
  )
}
