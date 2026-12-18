import type { ItemKind } from "@/lib/types"

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export function money(value: number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatDay(value: string | null) {
  if (!value) return "—"
  const [year, month, date] = value.slice(0, 10).split("-")
  const label = months[Number(month) - 1]
  if (!year || !label || !date) return value
  return `${date} ${label} ${year}`
}

function daysFromCivil(year: number, month: number, day: number) {
  const shiftedYear = year - (month <= 2 ? 1 : 0)
  const era = Math.floor(shiftedYear / 400)
  const yearOfEra = shiftedYear - era * 400
  const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1
  const dayOfEra = yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear
  return era * 146097 + dayOfEra - 719468
}

function civilFromDays(dayNumber: number) {
  const shifted = dayNumber + 719468
  const era = Math.floor(shifted / 146097)
  const dayOfEra = shifted - era * 146097
  const yearOfEra = Math.floor((dayOfEra - Math.floor(dayOfEra / 1460) + Math.floor(dayOfEra / 36524) - Math.floor(dayOfEra / 146096)) / 365)
  let year = yearOfEra + era * 400
  const dayOfYear = dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100))
  const monthPart = Math.floor((5 * dayOfYear + 2) / 153)
  const day = dayOfYear - Math.floor((153 * monthPart + 2) / 5) + 1
  const month = monthPart + (monthPart < 10 ? 3 : -9)
  year += month <= 2 ? 1 : 0
  return { year, month, day }
}

export function shiftCalendarMonth(day: string, months: number) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(day)
  if (!match) return day
  const absolute = Number(match[1]) * 12 + (Number(match[2]) - 1) + months
  const year = Math.floor(absolute / 12)
  const month = absolute - year * 12 + 1
  return `${year}-${String(month).padStart(2, "0")}-01`
}

export function shiftCalendarDay(day: string, days: number) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(day)
  if (!match) return day
  const civil = civilFromDays(daysFromCivil(Number(match[1]), Number(match[2]), Number(match[3])) + days)
  return `${civil.year}-${String(civil.month).padStart(2, "0")}-${String(civil.day).padStart(2, "0")}`
}

export function karachiParts(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4] ?? 0)
  const minute = Number(match[5] ?? 0)
  const zone = match[7]
  let offset = 0
  if (zone && zone !== "Z") {
    const sign = zone.startsWith("-") ? -1 : 1
    const hours = Number(zone.slice(1, 3))
    const minutes = Number(zone.slice(-2))
    offset = sign * (hours * 60 + minutes)
  }
  const total = daysFromCivil(year, month, day) * 1440 + hour * 60 + minute - offset + 5 * 60
  const civil = civilFromDays(Math.floor(total / 1440))
  const clock = ((total % 1440) + 1440) % 1440
  return {
    day: `${civil.year}-${String(civil.month).padStart(2, "0")}-${String(civil.day).padStart(2, "0")}`,
    hours: String(Math.floor(clock / 60)).padStart(2, "0"),
    minutes: String(clock % 60).padStart(2, "0"),
  }
}

export function formatWhen(value: string) {
  const parts = karachiParts(value)
  if (!parts || (!value.includes("T") && !value.includes(":"))) return formatDay(value)
  return `${formatDay(parts.day)}, ${parts.hours}:${parts.minutes}`
}

export function expiryState(date: string | null, today: string, soon: string) {
  if (!date) return "none" as const
  const day = date.slice(0, 10)
  if (day < today) return "expired" as const
  if (day <= soon) return "soon" as const
  return "ok" as const
}

export function kindLabel(kind: ItemKind) {
  return kind === "medicine" ? "Medicine" : "Treatment material"
}

export function tableFor(kind: ItemKind) {
  return kind === "medicine" ? "medicines" : "treatment_materials"
}

export function asNumber(value: unknown) {
  const number = typeof value === "number" ? value : Number(value)
  return Number.isFinite(number) ? number : 0
}

export function blankToNull(value: string) {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function roundMoney(value: number) {
  return Math.round(value * 100) / 100
}
