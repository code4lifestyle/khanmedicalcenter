import "server-only"

import { io } from "next/cache"

import { requireUser } from "@/lib/auth"
import { shiftDay, type ClinicClock } from "@/lib/clock"
import { asNumber, karachiParts, roundMoney } from "@/lib/format"

export type Medicine = {
  id: string
  name: string
  purchasePrice: number
  sellingPrice: number
  quantity: number
  expiryDate: string | null
  isLow: boolean
}

export type DayPoint = {
  day: string
  profit: number
}

export type SaleLine = {
  id: string
  billId: string
  name: string
  quantity: number
  profit: number
  soldAt: string
}

export type SaleReceipt = {
  id: string
  billNumber: string
  total: number
  soldAt: string
  lines: Array<{
    id: string
    name: string
    quantity: number
    unitPrice: number
    lineTotal: number
  }>
}

export type TrackerSnapshot = {
  medicines: Medicine[]
  stockValue: number
  todayProfit: number
  lowStock: Medicine[]
  points: DayPoint[]
  recentSales: SaleLine[]
}

const LOW_STOCK_DEFAULT = 10

export { LOW_STOCK_DEFAULT }

type MedicineRow = {
  id: string
  name: string
  purchase_price: number | string
  selling_price: number | string
  quantity: number
  expiry_date: string | null
  is_low: boolean
}

type BillRef = {
  id: string
  created_at: string
  notes: string | null
}

type SaleRow = {
  id: string
  item_id: string
  item_name: string
  quantity: number
  unit_price: number | string
  bills: BillRef | BillRef[] | null
}

function mapMedicine(row: MedicineRow): Medicine {
  return {
    id: row.id,
    name: row.name,
    purchasePrice: asNumber(row.purchase_price),
    sellingPrice: asNumber(row.selling_price),
    quantity: row.quantity,
    expiryDate: row.expiry_date,
    isLow: row.is_low,
  }
}

function billOf(row: SaleRow) {
  if (!row.bills) return null
  return Array.isArray(row.bills) ? row.bills[0] ?? null : row.bills
}

function karachiDay(iso: string) {
  return karachiParts(iso)?.day ?? iso.slice(0, 10)
}

function notedProfit(notes: string | null) {
  const match = notes?.match(/^profit=(-?\d+(?:\.\d+)?)$/)
  return match ? Number(match[1]) : null
}

export type LowStockItem = {
  id: string
  name: string
  quantity: number
}

export async function listLowStock(): Promise<LowStockItem[]> {
  const { supabase } = await requireUser()
  const { data, error } = await supabase
    .from("medicines")
    .select("id, name, quantity")
    .eq("is_low", true)
    .order("quantity")
    .order("name")
  if (error) return []
  return (data ?? []) as LowStockItem[]
}

export async function listMedicines() {
  const { supabase } = await requireUser()
  const { data, error } = await supabase
    .from("medicines")
    .select("id, name, purchase_price, selling_price, quantity, expiry_date, is_low")
    .order("name")
  if (error) throw new Error(error.message)
  return ((data ?? []) as MedicineRow[]).map(mapMedicine)
}

export async function getTracker(clock: ClinicClock, days: 7 | 30): Promise<TrackerSnapshot> {
  await io()
  const medicines = await listMedicines()
  const cost = new Map(medicines.map((medicine) => [medicine.id, medicine.purchasePrice]))
  const stockValue = roundMoney(medicines.reduce((sum, medicine) => sum + medicine.quantity * medicine.purchasePrice, 0))
  const from = `${shiftDay(clock.today, -(days - 1))}T00:00:00+05:00`

  const { supabase } = await requireUser()
  const { data, error } = await supabase
    .from("bill_items")
    .select("id, item_id, item_name, quantity, unit_price, bills!inner(id, created_at, notes)")
    .eq("item_kind", "medicine")
    .gte("bills.created_at", from)
    .lt("bills.created_at", clock.nextStartIso)

  if (error) throw new Error(error.message)

  const rows = (data ?? []) as SaleRow[]
  const byBill = new Map<string, { id: string; at: string; notes: string | null; lines: SaleRow[] }>()
  for (const row of rows) {
    const bill = billOf(row)
    if (!bill) continue
    const group = byBill.get(bill.id) ?? { id: bill.id, at: bill.created_at, notes: bill.notes, lines: [] }
    group.lines.push(row)
    byBill.set(bill.id, group)
  }

  const byDay = new Map<string, number>()
  const recentSales: SaleLine[] = []

  for (const group of byBill.values()) {
    const snapshot = notedProfit(group.notes)
    const day = karachiDay(group.at)
    let billProfit = 0

    if (snapshot !== null && group.lines.length === 1) {
      billProfit = snapshot
      const line = group.lines[0]
      recentSales.push({
        id: line.id,
        billId: group.id,
        name: line.item_name,
        quantity: line.quantity,
        profit: roundMoney(snapshot),
        soldAt: group.at,
      })
    } else {
      for (const line of group.lines) {
        const known = cost.get(line.item_id)
        const profit = known === undefined ? 0 : (asNumber(line.unit_price) - known) * line.quantity
        billProfit += profit
        recentSales.push({
          id: line.id,
          billId: group.id,
          name: line.item_name,
          quantity: line.quantity,
          profit: roundMoney(profit),
          soldAt: group.at,
        })
      }
    }

    byDay.set(day, (byDay.get(day) ?? 0) + billProfit)
  }

  const points: DayPoint[] = []
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const day = shiftDay(clock.today, -offset)
    points.push({ day, profit: roundMoney(byDay.get(day) ?? 0) })
  }

  recentSales.sort((a, b) => (a.soldAt < b.soldAt ? 1 : -1))

  return {
    medicines,
    stockValue,
    todayProfit: roundMoney(byDay.get(clock.today) ?? 0),
    lowStock: medicines.filter((medicine) => medicine.isLow),
    points,
    recentSales: recentSales.slice(0, 12),
  }
}

export async function getSale(id: string): Promise<SaleReceipt | null> {
  const { supabase } = await requireUser()
  const { data, error } = await supabase
    .from("bills")
    .select("id, bill_number, grand_total, created_at, bill_items(id, item_name, quantity, unit_price, line_total, item_kind)")
    .eq("id", id)
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) return null

  const items = Array.isArray(data.bill_items) ? data.bill_items : []
  return {
    id: data.id,
    billNumber: data.bill_number,
    total: asNumber(data.grand_total),
    soldAt: data.created_at,
    lines: items
      .filter((item) => item.item_kind === "medicine")
      .map((item) => ({
        id: item.id,
        name: item.item_name,
        quantity: item.quantity,
        unitPrice: asNumber(item.unit_price),
        lineTotal: asNumber(item.line_total),
      })),
  }
}
