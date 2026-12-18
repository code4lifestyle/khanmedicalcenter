import { cn } from "@/lib/utils"

export const brandName = "Khan Medical Center"

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9 shrink-0", className)} aria-hidden="true">
      <circle cx="20" cy="20" r="20" className="fill-primary" />
      <circle cx="20" cy="20" r="16.25" fill="none" className="stroke-primary-foreground" strokeWidth="1" opacity="0.45" />
      <path className="fill-primary-foreground" d="M17.25 8.5h5.5v8.75H31.5v5.5H22.75V31.5h-5.5V22.75H8.5v-5.5h8.75V8.5z" />
    </svg>
  )
}
