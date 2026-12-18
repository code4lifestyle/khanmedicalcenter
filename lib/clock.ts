import "server-only"

import { io } from "next/cache"

import { shiftCalendarDay } from "@/lib/format"

export type ClinicClock = {
  today: string
  soon: string
  startIso: string
  nextStartIso: string
}

export async function clinicClock(): Promise<ClinicClock> {
  await io()
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())

  return {
    today,
    soon: shiftDay(today, 30),
    startIso: `${today}T00:00:00+05:00`,
    nextStartIso: `${shiftDay(today, 1)}T00:00:00+05:00`,
  }
}

export function shiftDay(day: string, days: number) {
  return shiftCalendarDay(day, days)
}
