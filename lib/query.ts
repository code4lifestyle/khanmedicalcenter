import type { BillStatus, ListQuery, StockFilter } from "@/lib/types"

type RawSearch = Record<string, string | string[] | undefined>

function one(raw: RawSearch, key: string) {
  const value = raw[key]
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? ""
}

function stockFilter(value: string): StockFilter {
  return value === "low" || value === "expiring" ? value : "all"
}

function statusFilter(value: string): "" | BillStatus {
  return value === "paid" || value === "unpaid" ? value : ""
}

export async function readQuery(searchParams: Promise<RawSearch>): Promise<ListQuery> {
  const raw = await searchParams
  const page = Number(one(raw, "page"))
  return {
    q: one(raw, "q"),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    category: one(raw, "category"),
    stock: stockFilter(one(raw, "stock")),
    status: statusFilter(one(raw, "status")),
    from: /^\d{4}-\d{2}-\d{2}$/.test(one(raw, "from")) ? one(raw, "from") : "",
    to: /^\d{4}-\d{2}-\d{2}$/.test(one(raw, "to")) ? one(raw, "to") : "",
  }
}

export function likeTerm(value: string) {
  return value.replace(/[%_,]/g, " ").replace(/\s+/g, " ").trim()
}

export function queryString(query: ListQuery, extras?: Record<string, string>) {
  const params = new URLSearchParams()
  if (query.q) params.set("q", query.q)
  if (query.category) params.set("category", query.category)
  if (query.stock !== "all") params.set("stock", query.stock)
  if (query.status) params.set("status", query.status)
  if (query.from) params.set("from", query.from)
  if (query.to) params.set("to", query.to)
  if (extras) {
    for (const [key, value] of Object.entries(extras)) {
      if (value) params.set(key, value)
    }
  }
  const text = params.toString()
  return text ? `?${text}` : ""
}
