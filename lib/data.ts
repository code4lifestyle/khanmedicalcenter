import "server-only"

import { z } from "zod"

import { requireUser } from "@/lib/auth"
import type { ClinicClock } from "@/lib/clock"
import { shiftDay } from "@/lib/clock"
import { asNumber, tableFor } from "@/lib/format"
import { likeTerm } from "@/lib/query"
import type {
  BillDetail,
  BillItem,
  BillStatus,
  BillSummary,
  CatalogItem,
  InventoryItem,
  ItemKind,
  ListQuery,
  LowStockAlert,
  Patient,
  PatientOption,
} from "@/lib/types"
import { PAGE_SIZE } from "@/lib/types"

type InventoryRow = {
  id: string
  name: string
  generic_name: string | null
  brand: string | null
  strength: string | null
  manufacturer: string | null
  batch_number: string | null
  expiry_date: string | null
  purchase_price: number | string
  selling_price: number | string
  quantity: number
  min_stock: number
  is_low: boolean
  category: string | null
  updated_at: string
}

type PatientRow = {
  id: string
  name: string
  phone: string | null
  age: number | null
  gender: Patient["gender"]
  address: string | null
  notes: string | null
  created_at: string
}

type BillRow = {
  id: string
  bill_number: string
  customer_name: string
  patient_id: string | null
  subtotal: number | string
  discount: number | string
  tax: number | string
  grand_total: number | string
  status: BillStatus
  notes: string | null
  created_at: string
  bill_items?: Array<{
    id: string
    item_kind: ItemKind
    item_id: string
    item_name: string
    quantity: number
    unit_price: number | string
    line_total: number | string
  }>
}

function mapItem(row: InventoryRow): InventoryItem {
  return {
    id: row.id,
    name: row.name,
    generic_name: row.generic_name,
    brand: row.brand,
    strength: row.strength,
    manufacturer: row.manufacturer,
    batch_number: row.batch_number,
    expiry_date: row.expiry_date,
    purchase_price: asNumber(row.purchase_price),
    selling_price: asNumber(row.selling_price),
    quantity: row.quantity,
    min_stock: row.min_stock,
    is_low: row.is_low,
    category: row.category,
    updated_at: row.updated_at,
  }
}

function mapPatient(row: PatientRow): Patient {
  return row
}

function mapBill(row: BillRow): BillSummary {
  return {
    id: row.id,
    bill_number: row.bill_number,
    customer_name: row.customer_name,
    patient_id: row.patient_id,
    subtotal: asNumber(row.subtotal),
    discount: asNumber(row.discount),
    tax: asNumber(row.tax),
    grand_total: asNumber(row.grand_total),
    status: row.status,
    notes: row.notes,
    created_at: row.created_at,
  }
}

function mapBillItem(row: NonNullable<BillRow["bill_items"]>[number]): BillItem {
  return {
    id: row.id,
    item_kind: row.item_kind,
    item_id: row.item_id,
    item_name: row.item_name,
    quantity: row.quantity,
    unit_price: asNumber(row.unit_price),
    line_total: asNumber(row.line_total),
  }
}

function isUuid(value: string) {
  return z.uuid().safeParse(value).success
}

export async function listInventory(kind: ItemKind, query: ListQuery, clock: ClinicClock) {
  const { supabase } = await requireUser()
  const from = (query.page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1
  let request = supabase.from(tableFor(kind)).select("*", { count: "exact" })
  const term = likeTerm(query.q)

  if (term) {
    request = request.or(
      `name.ilike.%${term}%,generic_name.ilike.%${term}%,brand.ilike.%${term}%,batch_number.ilike.%${term}%`,
    )
  }
  if (query.category) request = request.eq("category", query.category)
  if (query.stock === "low") request = request.eq("is_low", true)
  if (query.stock === "expiring") request = request.not("expiry_date", "is", null).lte("expiry_date", clock.soon)

  const { data, error, count } = await request.order("name", { ascending: true }).range(from, to)
  if (error) throw new Error(error.message)

  const { data: categoryRows, error: categoryError } = await supabase
    .from(tableFor(kind))
    .select("category")
    .not("category", "is", null)

  if (categoryError) throw new Error(categoryError.message)

  const categories = [
    ...new Set(
      ((categoryRows ?? []) as Array<{ category: string | null }>)
        .map((row) => row.category)
        .filter((category): category is string => Boolean(category)),
    ),
  ].sort((a, b) => a.localeCompare(b))

  return {
    items: ((data ?? []) as InventoryRow[]).map(mapItem),
    total: count ?? 0,
    categories,
  }
}

export async function getDashboard(clock: ClinicClock) {
  const { supabase } = await requireUser()
  const [medicineCount, patientCount, lowMedicineCount, lowMaterialCount, lowMedicines, lowMaterials, todayBills, recentBills] =
    await Promise.all([
    supabase.from("medicines").select("id", { count: "exact", head: true }),
    supabase.from("patients").select("id", { count: "exact", head: true }),
    supabase.from("medicines").select("id", { count: "exact", head: true }).eq("is_low", true),
    supabase.from("treatment_materials").select("id", { count: "exact", head: true }).eq("is_low", true),
    supabase
      .from("medicines")
      .select("id, name, strength, quantity, min_stock")
      .eq("is_low", true)
      .order("quantity", { ascending: true })
      .limit(8),
    supabase
      .from("treatment_materials")
      .select("id, name, strength, quantity, min_stock")
      .eq("is_low", true)
      .order("quantity", { ascending: true })
      .limit(8),
    supabase
      .from("bills")
      .select("grand_total")
      .gte("created_at", clock.startIso)
      .lt("created_at", clock.nextStartIso),
    supabase
      .from("bills")
      .select("id, bill_number, customer_name, patient_id, subtotal, discount, tax, grand_total, status, notes, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ])

  for (const result of [medicineCount, patientCount, lowMedicineCount, lowMaterialCount, lowMedicines, lowMaterials, todayBills, recentBills]) {
    if (result.error) throw new Error(result.error.message)
  }

  const alerts: LowStockAlert[] = [
    ...((lowMedicines.data ?? []) as Array<{
      id: string
      name: string
      strength: string | null
      quantity: number
      min_stock: number
    }>).map((row) => ({ ...row, kind: "medicine" as const })),
    ...((lowMaterials.data ?? []) as Array<{
      id: string
      name: string
      strength: string | null
      quantity: number
      min_stock: number
    }>).map((row) => ({ ...row, kind: "material" as const })),
  ]
    .sort((a, b) => a.quantity - b.quantity)
    .slice(0, 8)

  const sales = ((todayBills.data ?? []) as Array<{ grand_total: number | string }>).reduce(
    (sum, row) => sum + asNumber(row.grand_total),
    0,
  )

  return {
    medicines: medicineCount.count ?? 0,
    patients: patientCount.count ?? 0,
    lowStock: (lowMedicineCount.count ?? 0) + (lowMaterialCount.count ?? 0),
    todaySales: sales,
    todayBills: todayBills.data?.length ?? 0,
    alerts,
    recent: ((recentBills.data ?? []) as BillRow[]).map(mapBill),
  }
}

export async function listPatients(query: ListQuery) {
  const { supabase } = await requireUser()
  const from = (query.page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1
  let request = supabase.from("patients").select("*", { count: "exact" })
  const term = likeTerm(query.q)
  if (term) request = request.or(`name.ilike.%${term}%,phone.ilike.%${term}%`)

  const { data, error, count } = await request.order("name", { ascending: true }).range(from, to)
  if (error) throw new Error(error.message)
  return { patients: ((data ?? []) as PatientRow[]).map(mapPatient), total: count ?? 0 }
}

export async function getPatient(id: string) {
  if (!isUuid(id)) return null
  const { supabase } = await requireUser()
  const { data, error } = await supabase.from("patients").select("*").eq("id", id).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? mapPatient(data as PatientRow) : null
}

export async function patientBills(patientId: string) {
  const { supabase } = await requireUser()
  const { data, error } = await supabase
    .from("bills")
    .select("id, bill_number, customer_name, patient_id, subtotal, discount, tax, grand_total, status, notes, created_at")
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return ((data ?? []) as BillRow[]).map(mapBill)
}

export async function listBills(query: ListQuery) {
  const { supabase } = await requireUser()
  const from = (query.page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1
  let request = supabase
    .from("bills")
    .select("id, bill_number, customer_name, patient_id, subtotal, discount, tax, grand_total, status, notes, created_at", {
      count: "exact",
    })
  const term = likeTerm(query.q)
  if (term) request = request.or(`bill_number.ilike.%${term}%,customer_name.ilike.%${term}%`)
  if (query.status) request = request.eq("status", query.status)
  if (query.from) request = request.gte("created_at", `${query.from}T00:00:00+05:00`)
  if (query.to) request = request.lt("created_at", `${shiftDay(query.to, 1)}T00:00:00+05:00`)

  const { data, error, count } = await request.order("created_at", { ascending: false }).range(from, to)
  if (error) throw new Error(error.message)
  return { bills: ((data ?? []) as BillRow[]).map(mapBill), total: count ?? 0 }
}

export async function getBill(id: string): Promise<BillDetail | null> {
  if (!isUuid(id)) return null
  const { supabase } = await requireUser()
  const { data, error } = await supabase.from("bills").select("*, bill_items(*)").eq("id", id).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const row = data as BillRow
  return {
    ...mapBill(row),
    items: (row.bill_items ?? []).map(mapBillItem).sort((a, b) => a.item_name.localeCompare(b.item_name)),
  }
}

export async function billingSources() {
  const { supabase } = await requireUser()
  const [medicines, materials, patients] = await Promise.all([
    supabase.from("medicines").select("id, name, strength, selling_price, quantity").order("name").limit(500),
    supabase.from("treatment_materials").select("id, name, strength, selling_price, quantity").order("name").limit(500),
    supabase.from("patients").select("id, name, phone").order("name").limit(500),
  ])
  if (medicines.error) throw new Error(medicines.error.message)
  if (materials.error) throw new Error(materials.error.message)
  if (patients.error) throw new Error(patients.error.message)

  const toCatalog = (
    rows: Array<{ id: string; name: string; strength: string | null; selling_price: number | string; quantity: number }>,
    kind: ItemKind,
  ): CatalogItem[] =>
    rows.map((row) => ({
      id: row.id,
      kind,
      name: row.name,
      detail: row.strength,
      price: asNumber(row.selling_price),
      quantity: row.quantity,
    }))

  return {
    catalog: [
      ...toCatalog((medicines.data ?? []) as Array<{ id: string; name: string; strength: string | null; selling_price: number | string; quantity: number }>, "medicine"),
      ...toCatalog((materials.data ?? []) as Array<{ id: string; name: string; strength: string | null; selling_price: number | string; quantity: number }>, "material"),
    ],
    patients: (patients.data ?? []) as PatientOption[],
  }
}

export async function salesReport(from: string, to: string) {
  const { supabase } = await requireUser()
  let request = supabase
    .from("bills")
    .select("id, bill_number, customer_name, patient_id, subtotal, discount, tax, grand_total, status, notes, created_at")
    .order("created_at", { ascending: false })
    .limit(2000)

  if (from) request = request.gte("created_at", `${from}T00:00:00+05:00`)
  if (to) request = request.lt("created_at", `${shiftDay(to, 1)}T00:00:00+05:00`)

  const { data, error } = await request
  if (error) throw new Error(error.message)
  const bills = ((data ?? []) as BillRow[]).map(mapBill)
  const summary = bills.reduce(
    (totals, bill) => {
      totals.count += 1
      totals.total += bill.grand_total
      if (bill.status === "paid") totals.paid += bill.grand_total
      else totals.unpaid += bill.grand_total
      return totals
    },
    { count: 0, total: 0, paid: 0, unpaid: 0 },
  )
  return { bills, summary }
}

export async function stockReport() {
  const { supabase } = await requireUser()
  const [medicines, materials] = await Promise.all([
    supabase.from("medicines").select("*").order("name"),
    supabase.from("treatment_materials").select("*").order("name"),
  ])
  if (medicines.error) throw new Error(medicines.error.message)
  if (materials.error) throw new Error(materials.error.message)
  return {
    medicines: ((medicines.data ?? []) as InventoryRow[]).map(mapItem),
    materials: ((materials.data ?? []) as InventoryRow[]).map(mapItem),
  }
}
