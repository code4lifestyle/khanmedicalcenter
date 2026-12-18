import { cn } from "@/lib/utils"

export const brandName = "Khan Medical Center"

export function BrandMark({ className, onPrimary = false }: { className?: string; onPrimary?: boolean }) {
  const tile = onPrimary ? "fill-primary-foreground" : "fill-primary"
  const ink = onPrimary ? "fill-primary" : "fill-primary-foreground"

  return (
    <svg viewBox="0 0 40 40" className={cn("size-9 shrink-0", className)} aria-hidden="true">
      <rect width="40" height="40" rx="12" className={tile} />
      <path className={ink} d="M18.6 5.2h2.8v2.3h2.3v2.8h-2.3v2.3h-2.8v-2.3h-2.3V7.5h2.3z" />
      <text
        x="20"
        y="31"
        textAnchor="middle"
        fontSize="13"
        letterSpacing="-0.04em"
        className={ink}
        style={{ fontFamily: "Outfit, ui-sans-serif, sans-serif", fontWeight: 300 }}
      >
        KMC
      </text>
    </svg>
  )
}
