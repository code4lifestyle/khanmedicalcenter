"use client"

import { useEffect } from "react"

import { Button } from "@/components/ui/button"

export function AutoPrint({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled) return
    const timer = window.setTimeout(() => window.print(), 400)
    return () => window.clearTimeout(timer)
  }, [enabled])

  return (
    <Button type="button" className="no-print" onClick={() => window.print()}>
      Print again
    </Button>
  )
}
