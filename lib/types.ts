export type Role = "admin" | "staff"
export type Gender = "male" | "female" | "other"
export type BillStatus = "paid" | "unpaid"
export type ItemKind = "medicine" | "material"
export type StockFilter = "all" | "low" | "expiring"

export type CurrentUser = {
  id: string
  email: string
  name: string
  role: Role
}

export type InventoryItem = {
  id: string
  name: string
  generic_name: string | null
  brand: string | null
  strength: string | null
  manufacturer: string | null
  batch_number: string | null
  expiry_date: string | null
  purchase_price: number
  selling_price: number
  quantity: number
  min_stock: number
  is_low: boolean
  category: string | null
  updated_at: string
}

export type Patient = {
  id: string
  name: string
  phone: string | null
  age: number | null
  gender: Gender | null
  address: string | null
  notes: string | null
  created_at: string
}

export type BillSummary = {
  id: string
  bill_number: string
  customer_name: string
  patient_id: string | null
  subtotal: number
  discount: number
  tax: number
  grand_total: number
  status: BillStatus
  notes: string | null
  created_at: string
}

export type BillItem = {
  id: string
  item_kind: ItemKind
  item_id: string
  item_name: string
  quantity: number
  unit_price: number
  line_total: number
}

export type BillDetail = BillSummary & {
  items: BillItem[]
}

export type CatalogItem = {
  id: string
  kind: ItemKind
  name: string
  detail: string | null
  price: number
  quantity: number
}

export type PatientOption = {
  id: string
  name: string
  phone: string | null
}

export type LowStockAlert = {
  id: string
  kind: ItemKind
  name: string
  strength: string | null
  quantity: number
  min_stock: number
}

export type ListQuery = {
  q: string
  page: number
  category: string
  stock: StockFilter
  status: "" | BillStatus
  from: string
  to: string
}

export const PAGE_SIZE = 10
