"use client"

import { Eye, EyeOff } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { money } from "@/lib/format"
import { cn } from "@/lib/utils"

export function Price({
  value,
  className,
  wrapperClassName,
  style,
  href,
}: {
  value: number
  className?: string
  wrapperClassName?: string
  style?: React.CSSProperties
  href?: string
}) {
  const [shown, setShown] = useState(true)
  const amount = (
    <>
      <span className="print:hidden">{shown ? money(value) : "••••"}</span>
      <span className="hidden print:inline">{money(value)}</span>
    </>
  )

  return (
    <span className={cn("inline-flex items-center gap-1.5 align-middle", wrapperClassName)}>
      {href ? (
        <Link href={href} className={cn("tracking-wide outline-none", className)} style={style}>
          {amount}
        </Link>
      ) : (
        <span className={cn("tracking-wide", className)} style={style}>
          {amount}
        </span>
      )}
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setShown((current) => !current)
        }}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-primary print:hidden"
        aria-label={shown ? "Hide price" : "Show price"}
        aria-pressed={!shown}
      >
        {shown ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
      </button>
    </span>
  )
}
