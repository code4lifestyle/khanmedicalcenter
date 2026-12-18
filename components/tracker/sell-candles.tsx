import { formatDay, money } from "@/lib/format"
import type { SaleCandle } from "@/lib/tracker"

export function SellCandles({ candles, monthly = false }: { candles: SaleCandle[]; monthly?: boolean }) {
  const crowded = candles.length > 12
  const width = 640
  const height = crowded ? 300 : 260
  const padX = 20
  const padTop = crowded ? 86 : 28
  const padBottom = 36
  const innerWidth = width - padX * 2
  const innerHeight = height - padTop - padBottom
  const peak = Math.max(1, ...candles.map((candle) => candle.total))
  const slot = innerWidth / Math.max(candles.length, 1)
  const yOf = (value: number) => padTop + innerHeight * (1 - value / peak)

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="One candle for each day's total selling" className="h-64 w-full">
      <line x1={padX} x2={width - padX} y1={yOf(0)} y2={yOf(0)} stroke="currentColor" strokeOpacity="0.2" />
      {candles.map((candle, index) => {
        const center = padX + index * slot + slot / 2
        const bodyWidth = Math.min(18, slot * 0.46)
        const top = yOf(candle.total)
        const bottom = yOf(0)
        const bodyHeight = Math.max(bottom - top, candle.total === 0 ? 0 : 4)
        const showDate = candles.length <= 7 || index % 5 === 0 || index === candles.length - 1
        return (
          <g key={candle.day}>
            {candle.total === 0 ? (
              <line x1={center - bodyWidth / 2} x2={center + bodyWidth / 2} y1={bottom} y2={bottom} stroke="currentColor" strokeOpacity="0.35" />
            ) : (
              <rect x={center - bodyWidth / 2} y={top} width={bodyWidth} height={bodyHeight} rx="2" fill="#34c759" />
            )}
            {candle.total > 0 ? (
              <text
                x={center}
                y={top - 8}
                textAnchor={crowded ? "start" : "middle"}
                transform={crowded ? `rotate(-90 ${center} ${top - 8})` : undefined}
                fill="currentColor"
                fontSize="11"
              >
                {money(candle.total)}
              </text>
            ) : null}
            {showDate ? (
              <text x={center} y={height - 10} textAnchor="middle" fill="currentColor" fontSize="11">
                {monthly ? formatDay(candle.day).split(" ")[1] : formatDay(candle.day).replace(/ \d{4}$/, "")}
              </text>
            ) : null}
            <title>{candle.total === 0 ? `${formatDay(candle.day)}: no sales` : `${formatDay(candle.day)}: sold ${money(candle.total)}`}</title>
          </g>
        )
      })}
    </svg>
  )
}
