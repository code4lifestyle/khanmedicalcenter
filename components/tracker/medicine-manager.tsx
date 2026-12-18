"use client"

import { useActionState, useState } from "react"

import { deleteMedicine, saveMedicine } from "@/actions/tracker"
import { Field, PageHeader } from "@/components/clinic/fields"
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
import { formatDay, money } from "@/lib/format"
import type { Medicine } from "@/lib/tracker"

const empty = { id: "", name: "", purchasePrice: "", sellingPrice: "", quantity: "", expiryDate: "" }

export function MedicineManager({ medicines, isAdmin }: { medicines: Medicine[]; isAdmin: boolean }) {
  const [removeState, removeAction, removing] = useActionState(deleteMedicine, idleState)
  const [confirmId, setConfirmId] = useState("")
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Medicine | null>(null)
  const [session, setSession] = useState(0)

  useActionFeedback(removeState, () => setConfirmId(""))

  function begin(medicine: Medicine | null) {
    setEditing(medicine)
    setSession((current) => current + 1)
    setOpen(true)
  }

  return (
    <div>
      <PageHeader title="Add medicine" description="Prices, stock, and expiry for every medicine.">
        <Button type="button" className="h-10 px-4" onClick={() => begin(null)}>
          Add medicine
        </Button>
      </PageHeader>

      <div className="grid gap-3">
        {medicines.length === 0 ? (
          <div className="rounded-3xl bg-card px-5 py-10 text-center shadow-[var(--shadow-neo)]">
            <p>No medicines yet.</p>
            <Button type="button" className="mt-4 h-10 px-4" onClick={() => begin(null)}>
              Add medicine
            </Button>
          </div>
        ) : (
          medicines.map((medicine) => (
            <article
              key={medicine.id}
              className={`rounded-3xl bg-card px-4 py-4 shadow-[var(--shadow-neo-sm)] sm:px-5 ${medicine.isLow ? "ring-1 ring-[#ff9f0a]" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base tracking-tight">{medicine.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Buy {money(medicine.purchasePrice)} · Sell {money(medicine.sellingPrice)} · {medicine.quantity} in stock
                    {medicine.expiryDate ? ` · Exp ${formatDay(medicine.expiryDate)}` : ""}
                    {medicine.isLow ? <span className="text-[#c93400] dark:text-[#ffb340]"> · Low stock</span> : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => begin(medicine)}>
                    Edit
                  </Button>
                  {isAdmin ? (
                    confirmId === medicine.id ? (
                      <form action={removeAction} className="flex gap-2">
                        <input type="hidden" name="id" value={medicine.id} />
                        <Button type="submit" size="sm" variant="destructive" disabled={removing}>
                          {removing ? "Deleting..." : "Confirm"}
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => setConfirmId("")}>
                          Keep
                        </Button>
                      </form>
                    ) : (
                      <Button type="button" variant="outline" size="sm" onClick={() => setConfirmId(medicine.id)}>
                        Delete
                      </Button>
                    )
                  ) : null}
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-card sm:max-w-xl lg:max-w-2xl">
          <MedicineFields key={session} medicine={editing} onClose={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function MedicineFields({ medicine, onClose }: { medicine: Medicine | null; onClose: () => void }) {
  const [state, action, pending] = useActionState(saveMedicine, idleState)
  const [form, setForm] = useState(() =>
    medicine
      ? {
          id: medicine.id,
          name: medicine.name,
          purchasePrice: String(medicine.purchasePrice),
          sellingPrice: String(medicine.sellingPrice),
          quantity: String(medicine.quantity),
          expiryDate: medicine.expiryDate?.slice(0, 10) ?? "",
        }
      : empty,
  )

  useActionFeedback(state, onClose)

  return (
    <form action={action} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{form.id ? "Edit medicine" : "Add medicine"}</DialogTitle>
        <DialogDescription>Name, prices, stock, and an optional expiry date.</DialogDescription>
      </DialogHeader>
      <input type="hidden" name="id" value={form.id} />
      <div className="grid grid-cols-1 items-start gap-x-4 gap-y-4 @md:grid-cols-2">
        <Field label="Name" htmlFor="medicine-name" error={state.fieldErrors?.name}>
          <Input id="medicine-name" name="name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </Field>
        <Field label="Expiry date" htmlFor="medicine-expiry" error={state.fieldErrors?.expiryDate} hint="Optional">
          <Input id="medicine-expiry" name="expiryDate" type="date" value={form.expiryDate} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} />
        </Field>
        <Field label="Purchase price" htmlFor="medicine-purchase" error={state.fieldErrors?.purchasePrice}>
          <Input id="medicine-purchase" name="purchasePrice" type="number" min="0" step="0.01" required value={form.purchasePrice} onChange={(event) => setForm({ ...form, purchasePrice: event.target.value })} />
        </Field>
        <Field label="Selling price" htmlFor="medicine-selling" error={state.fieldErrors?.sellingPrice}>
          <Input id="medicine-selling" name="sellingPrice" type="number" min="0" step="0.01" required value={form.sellingPrice} onChange={(event) => setForm({ ...form, sellingPrice: event.target.value })} />
        </Field>
        <Field label="Current stock" htmlFor="medicine-quantity" error={state.fieldErrors?.quantity} className="@md:col-span-2">
          <Input id="medicine-quantity" name="quantity" type="number" min="0" step="1" required value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} />
        </Field>
      </div>
      {state.status === "error" && state.message ? <p className="text-sm text-destructive">{state.message}</p> : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : form.id ? "Save changes" : "Add medicine"}
        </Button>
      </DialogFooter>
    </form>
  )
}
