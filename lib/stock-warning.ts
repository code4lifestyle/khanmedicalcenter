export const STOCK_VALUE_WARNING = 10

export function stockValueIsLow(value: number) {
  return value < STOCK_VALUE_WARNING
}
