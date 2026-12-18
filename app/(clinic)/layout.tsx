import { Suspense } from "react"

import { SetupScreen } from "@/components/clinic/setup-screen"
import { AppShell } from "@/components/clinic/shell"
import { ClinicFallback, PageSkeleton } from "@/components/clinic/skeletons"
import { getCurrentUser } from "@/lib/auth"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { listLowStock } from "@/lib/tracker"

export const instant = false

export default function ClinicLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) return <SetupScreen />

  return (
    <Suspense fallback={<ClinicFallback />}>
      <ClinicFrame>{children}</ClinicFrame>
    </Suspense>
  )
}

async function ClinicFrame({ children }: { children: React.ReactNode }) {
  const [user, lowStock] = await Promise.all([getCurrentUser(), listLowStock()])
  return (
    <AppShell user={user} lowStock={lowStock}>
      <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
    </AppShell>
  )
}
