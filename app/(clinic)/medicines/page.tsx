import { MedicineManager } from "@/components/tracker/medicine-manager"
import { requireUser } from "@/lib/auth"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { listMedicines } from "@/lib/tracker"

export const metadata = { title: "Add medicine" }

export default async function MedicinesPage() {
  if (!isSupabaseConfigured()) return null
  const [{ user }, medicines] = await Promise.all([requireUser(), listMedicines()])

  return <MedicineManager medicines={medicines} isAdmin={user.role === "admin"} />
}
