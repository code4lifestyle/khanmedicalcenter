"use client"

import { useMemo, useState } from "react"
import { useActionState } from "react"
import { Trash2 } from "lucide-react"

import { createBill } from "@/actions/bills"
import { Field, NativeSelect } from "@/components/clinic/fields"
import { Price } from "@/components/clinic/price"
import { useActionFeedback } from "@/components/clinic/use-action-feedback"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { idleState } from "@/lib/action-state"
import { kindLabel, money, roundMoney } from "@/lib/format"
import type { CatalogItem, ItemKind, PatientOption } from "@/lib/types"

type Line = {
  key: string
  kind: ItemKind
  id: string
  name: string
  detail: string | null
  quantity: number
  unitPrice: number
  available: number
}

export function BillForm({ catalog, patients }: { catalog: CatalogItem[]; patients: PatientOption[] }) {
  const [state, action, pending] = useActionState(createBill, idleState)
  useActionFeedback(state)
  const [patientId, setPatientId] = useState("")
  const [customerName, setCustomerName] = useState("Walk-in")
  const [kind, setKind] = useState<ItemKind>("medicine")
  const [itemId, setItemId] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [filter, setFilter] = useState("")
  const [lines, setLines] = useState<Line[]>([])
  const [lineError, setLineError] = useState("")
  const [discount, setDiscount] = useState(0)
  const [taxPercent, setTaxPercent] = useState(0)

  const options = useMemo(
    () =>
      catalog.filter((item) => {
        if (item.kind !== kind) return false
        const haystack = `${item.name} ${item.detail ?? ""}`.toLowerCase()
        return haystack.includes(filter.trim().toLowerCase())
      }),
    [catalog, filter, kind],
  )

  const subtotal = roundMoney(lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0))
  const discountValue = Math.min(subtotal, Math.max(0, Number.isFinite(discount) ? discount : 0))
  const taxValue = roundMoney(((subtotal - discountValue) * (Number.isFinite(taxPercent) ? taxPercent : 0)) / 100)
  const grandTotal = roundMoney(subtotal - discountValue + taxValue)

  function reserved(item: CatalogItem) {
    return lines.filter((line) => line.kind === item.kind && line.id === item.id).reduce((sum, line) => sum + line.quantity, 0)
  }

  function addLine() {
    const item = catalog.find((entry) => entry.kind === kind && entry.id === itemId)
    if (!item) {
      setLineError("Choose an item.")
      return
    }
    const remaining = item.quantity - reserved(item)
    if (quantity < 1 || quantity > remaining) {
      setLineError(remaining > 0 ? `Only ${remaining} left in stock.` : "This item is out of stock.")
      return
    }
    setLineError("")
    setLines((current) => {
      const existing = current.find((line) => line.kind === item.kind && line.id === item.id)
      if (existing) {
        return current.map((line) =>
          line.key === existing.key ? { ...line, quantity: line.quantity + quantity } : line,
        )
      }
      return [
        ...current,
        {
          key: `${item.kind}-${item.id}`,
          kind: item.kind,
          id: item.id,
          name: item.name,
          detail: item.detail,
          quantity,
          unitPrice: item.price,
          available: item.quantity,
        },
      ]
    })
    setQuantity(1)
  }

  return (
    <form action={action} className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
      <input type="hidden" name="patientId" value={patientId} />
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(lines.map((line) => ({ kind: line.kind, id: line.id, quantity: line.quantity })))}
      />
      <Card className="glass-panel">
        <CardHeader>
          <CardTitle>Customer and items</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Patient">
              <NativeSelect
                value={patientId}
                onChange={(event) => {
                  const nextId = event.target.value
                  setPatientId(nextId)
                  const patient = patients.find((entry) => entry.id === nextId)
                  setCustomerName(patient?.name ?? "Walk-in")
                }}
              >
                <option value="">Walk-in customer</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name}
                    {patient.phone ? ` · ${patient.phone}` : ""}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Name on invoice" htmlFor="customerName" error={state.fieldErrors?.customerName}>
              <Input
                id="customerName"
                name="customerName"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                className="h-10"
              />
            </Field>
          </div>

          <div className="grid gap-3 rounded-xl border border-border/70 bg-background/40 p-3 md:grid-cols-[8rem_minmax(0,1fr)_6rem_auto]">
            <NativeSelect
              aria-label="Item type"
              value={kind}
              onChange={(event) => {
                setKind(event.target.value as ItemKind)
                setItemId("")
              }}
            >
              <option value="medicine">Medicine</option>
              <option value="material">Material</option>
            </NativeSelect>
            <div className="grid gap-2">
              <Input
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder="Filter items"
                className="h-10"
              />
              <NativeSelect aria-label="Item" value={itemId} onChange={(event) => setItemId(event.target.value)}>
                <option value="">Select an item</option>
                {options.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                    {item.detail ? ` · ${item.detail}` : ""} · {item.quantity} in stock · {money(item.price)}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <Input
              aria-label="Quantity"
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value))}
              className="h-10"
            />
            <Button type="button" className="h-10" onClick={addLine}>
              Add
            </Button>
          </div>
          {lineError ? <p className="text-sm text-destructive">{lineError}</p> : null}
          {state.status === "error" && state.message ? <p className="text-sm text-destructive">{state.message}</p> : null}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-2 font-medium">Item</th>
                  <th className="py-2 font-medium">Qty</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-muted-foreground">
                      Add medicines or treatment materials to this bill.
                    </td>
                  </tr>
                ) : (
                  lines.map((line) => (
                    <tr key={line.key} className="border-t">
                      <td className="py-2">
                        <p className="font-medium">{line.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {kindLabel(line.kind)}
                          {line.detail ? ` · ${line.detail}` : ""} · <Price value={line.unitPrice} />
                        </p>
                      </td>
                      <td className="py-2">{line.quantity}</td>
                      <td className="py-2 text-right">
                        <Price value={line.unitPrice * line.quantity} />
                      </td>
                      <td className="py-2 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove ${line.name}`}
                          onClick={() => setLines((current) => current.filter((entry) => entry.key !== line.key))}
                        >
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-panel h-fit">
        <CardHeader>
          <CardTitle>Totals</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Field label="Discount (PKR)" htmlFor="discount" error={state.fieldErrors?.discount}>
            <Input
              id="discount"
              name="discount"
              type="number"
              min="0"
              step="0.01"
              value={Number.isFinite(discount) ? discount : 0}
              onChange={(event) => setDiscount(event.target.value === "" ? 0 : Number(event.target.value))}
              className="h-10"
            />
          </Field>
          <Field label="Tax (%)" htmlFor="taxPercent" error={state.fieldErrors?.taxPercent}>
            <Input
              id="taxPercent"
              name="taxPercent"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={Number.isFinite(taxPercent) ? taxPercent : 0}
              onChange={(event) => setTaxPercent(event.target.value === "" ? 0 : Number(event.target.value))}
              className="h-10"
            />
          </Field>
          <Field label="Payment" htmlFor="status">
            <NativeSelect id="status" name="status" defaultValue="paid">
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </NativeSelect>
          </Field>
          <Field label="Notes" htmlFor="notes">
            <Textarea id="notes" name="notes" rows={3} placeholder="Optional" />
          </Field>
          <div className="rounded-xl bg-background/60 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <Price value={subtotal} />
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <Price value={discountValue} />
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <Price value={taxValue} />
            </div>
            <div className="mt-2 flex justify-between border-t pt-2 text-base font-semibold">
              <span>Total</span>
              <Price value={grandTotal} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              The server recalculates these figures from current prices and deducts stock when the bill is saved.
            </p>
          </div>
          <Button type="submit" className="h-10" disabled={pending || lines.length === 0}>
            {pending ? "Saving bill..." : "Save bill"}
          </Button>
        </CardContent>
      </Card>
    </form>
  )
}
