"use client"

import Link from "next/link"
import { useActionState, useEffect, useState } from "react"

import { recordSale } from "@/actions/tracker"
import { Field, NativeSelect, PageHeader } from "@/components/clinic/fields"
import { Price } from "@/components/clinic/price"
import { useActionFeedback } from "@/components/clinic/use-action-feedback"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { idleState } from "@/lib/action-state"
import { formatWhen, money } from "@/lib/format"
import type { Medicine, SaleLine } from "@/lib/tracker"

export function SaleForm({
  medicines,
  recent,
  startOpen = false,
}: {
  medicines: Medicine[]
  recent: SaleLine[]
  startOpen?: boolean
}) {
  const [open, setOpen] = useState(startOpen)
  const [session, setSession] = useState(startOpen ? 1 : 0)

  useEffect(() => {
    if (!startOpen) return
    window.history.replaceState(null, "", "/sales")
  }, [startOpen])

  function begin() {
    setSession((current) => current + 1)
    setOpen(true)
  }

  return (
    <div>
      <PageHeader title="Sell medicine" description="Recent sales stay on this page. The sell form opens when you are ready to print a receipt.">
        <Button type="button" className="h-10 px-4" onClick={begin}>
          Sell medicine
        </Button>
      </PageHeader>

      <section className="rounded-3xl bg-card p-5 shadow-[var(--shadow-neo)]">
        <h2 className="text-lg tracking-tight">Recent sales</h2>
        <div className="mt-4 grid gap-3">
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sales yet.</p>
          ) : (
            recent.map((sale) => (
              <div key={sale.id} className="rounded-2xl bg-secondary px-4 py-3">
                <Link href={`/sales/${sale.billId}`} className="block">
                  {sale.name}
                </Link>
                <p className="mt-1 flex flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
                  <span>{sale.quantity} sold ·</span>
                  <Price value={sale.profit} />
                  <span>· {formatWhen(sale.soldAt)}</span>
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-card sm:max-w-lg lg:max-w-xl">
          <SaleFields key={session} medicines={medicines} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SaleFields({ medicines }: { medicines: Medicine[] }) {
  const [state, action, pending] = useActionState(recordSale, idleState)
  const [medicineId, setMedicineId] = useState("")
  const [quantity, setQuantity] = useState("1")
  const [sellPrice, setSellPrice] = useState("")

  useActionFeedback(state, () => {
    setQuantity("1")
    setSellPrice("")
  })

  const selected = medicines.find((medicine) => medicine.id === medicineId) ?? null
  const qty = Number(quantity)
  const charged = sellPrice.trim() === "" ? selected?.sellingPrice : Number(sellPrice)
  const total = selected && charged !== undefined && Number.isFinite(charged) && Number.isFinite(qty) && qty > 0 ? charged * qty : null

  return (
    <form action={action} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Sell medicine</DialogTitle>
        <DialogDescription>The usual sell price is shown in the price field. Change it for this bill if you need to.</DialogDescription>
      </DialogHeader>
      {medicines.length === 0 ? <p className="text-sm text-muted-foreground">Add a medicine before recording a sale.</p> : null}
      <div className="grid grid-cols-1 items-start gap-4 @md:grid-cols-2">
        <Field label="Medicine" htmlFor="sale-medicine" error={state.fieldErrors?.medicineId} className="@md:col-span-2">
          <NativeSelect
            id="sale-medicine"
            name="medicineId"
            required
            value={medicineId}
            onChange={(event) => {
              setMedicineId(event.target.value)
              setSellPrice("")
            }}
          >
            <option value="">Choose a medicine</option>
            {medicines.map((medicine) => (
              <option key={medicine.id} value={medicine.id}>
                {medicine.name} · {medicine.quantity} in stock
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Quantity" htmlFor="sale-quantity" error={state.fieldErrors?.quantity}>
          <Input id="sale-quantity" name="quantity" type="number" min="1" step="1" required value={quantity} onChange={(event) => setQuantity(event.target.value)} />
        </Field>
        <Field label="Sell price" htmlFor="sale-price">
          <Input
            id="sale-price"
            name="sellPrice"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={sellPrice}
            placeholder={selected ? String(selected.sellingPrice) : "Choose a medicine"}
            onChange={(event) => setSellPrice(event.target.value)}
          />
        </Field>
      </div>
      <div className="rounded-xl bg-secondary px-4 py-3">
        {total !== null && charged !== undefined ? (
          <p className="text-sm">
            <span className="inline-flex flex-wrap items-center gap-x-1">
              <span>{qty} ×</span>
              <Price value={charged} />
              <span>· Total</span>
              <Price value={total} />
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Choose a medicine to see its sell price.</p>
        )}
      </div>
      {state.status === "error" && state.message ? <p className="text-sm text-destructive">{state.message}</p> : null}
      <DialogFooter>
        <Button type="submit" disabled={pending || medicines.length === 0}>
          {pending ? "Saving..." : "Save and print"}
        </Button>
      </DialogFooter>
    </form>
  )
}
