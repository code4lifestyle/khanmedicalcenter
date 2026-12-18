import { io } from "next/cache"

import { SaleForm } from "@/components/tracker/sale-form"
import { clinicClock } from "@/lib/clock"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getTracker } from "@/lib/tracker"

export const metadata = { title: "Sell medicine" }

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  if (!isSupabaseConfigured()) return null
  await io()
  const params = await searchParams
  const raw = Array.isArray(params.sell) ? params.sell[0] : params.sell
  const clock = await clinicClock()
  const tracker = await getTracker(clock, 30)

  return <SaleForm medicines={tracker.medicines} recent={tracker.recentSales} startOpen={raw === "1"} />
}
