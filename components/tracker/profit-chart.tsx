import { formatDay, money } from "@/lib/format"
import type { DayPoint } from "@/lib/tracker"

export function ProfitChart({ points }: { points: DayPoint[] }) {
  const width = 640
  const height = 220
  const padX = 12
  const padTop = 16
  const padBottom = 32
  const innerWidth = width - padX * 2
  const innerHeight = height - padTop - padBottom
  const mid = padTop + innerHeight / 2
  const peak = Math.max(1, ...points.map((point) => Math.abs(point.profit)))
  const slot = innerWidth / Math.max(points.length, 1)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Daily profit and loss for the last ${points.length} days`}
      className="h-56 w-full text-primary"
    >
      <line x1={padX} x2={width - padX} y1={mid} y2={mid} stroke="currentColor" strokeOpacity="0.35" />
      {points.map((point, index) => {
        const barHeight = (Math.abs(point.profit) / peak) * (innerHeight / 2 - 8)
        const x = padX + index * slot + slot * 0.22
        const barWidth = slot * 0.56
        const y = point.profit >= 0 ? mid - barHeight : mid
        const showLabel = points.length <= 7 || index % 5 === 0 || index === points.length - 1
        return (
          <g key={point.day}>
            <rect x={x} y={y} width={barWidth} height={Math.max(barHeight, point.profit === 0 ? 0 : 2)} rx="0" fill="currentColor" opacity={point.profit === 0 ? 0.2 : 0.85} />
            {showLabel ? (
              <text x={x + barWidth / 2} y={height - 8} textAnchor="middle" fill="currentColor" fontSize="11">
                {formatDay(point.day).replace(/ \d{4}$/, "")}
              </text>
            ) : null}
            <title>{`${formatDay(point.day)}: ${money(point.profit)}`}</title>
          </g>
        )
      })}
    </svg>
  )
}
