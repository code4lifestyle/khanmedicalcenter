"use client"

import { useState } from "react"
import { useActionState } from "react"
import { Pencil, SlidersHorizontal, Trash2 } from "lucide-react"

import { adjustInventoryStock, deleteInventoryItem, saveInventoryItem } from "@/actions/inventory"
import { useActionFeedback } from "@/components/clinic/use-action-feedback"
import { Field, NativeSelect } from "@/components/clinic/fields"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { idleState } from "@/lib/action-state"
import { suggestedCategories } from "@/lib/catalog"
import type { InventoryItem, ItemKind } from "@/lib/types"

const controlClass = "h-10"

export function ItemDialog({
  kind,
  item,
  categories,
}: {
  kind: ItemKind
  item?: InventoryItem
  categories: string[]
}) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(saveInventoryItem, idleState)
  useActionFeedback(state, () => setOpen(false))
  const errors = state.fieldErrors ?? {}
  const options = [...new Set([...suggestedCategories(kind), ...categories])]
  const noun = kind === "medicine" ? "medicine" : "material"
  const prefix = item?.id ?? `new-${kind}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          item ? (
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${item.name}`} />
          ) : (
            <Button className="h-10" />
          )
        }
      >
        {item ? <Pencil /> : `Add ${noun}`}
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{item ? `Edit ${item.name}` : `Add ${noun}`}</DialogTitle>
          <DialogDescription>
            {item
              ? "Price, batch, and reorder level can be changed here. Use Adjust stock to change the quantity."
              : "Opening quantity is recorded as the first stock movement."}
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="grid max-h-[65vh] gap-4 overflow-y-auto pr-1">
          <input type="hidden" name="kind" value={kind} />
          {item ? <input type="hidden" name="id" value={item.id} /> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor={`${prefix}-name`} error={errors.name}>
              <Input id={`${prefix}-name`} name="name" required defaultValue={item?.name} className={controlClass} />
            </Field>
            <Field label="Generic name" htmlFor={`${prefix}-genericName`} error={errors.genericName}>
              <Input id={`${prefix}-genericName`} name="genericName" defaultValue={item?.generic_name ?? ""} className={controlClass} />
            </Field>
            <Field label="Brand" htmlFor={`${prefix}-brand`} error={errors.brand}>
              <Input id={`${prefix}-brand`} name="brand" defaultValue={item?.brand ?? ""} className={controlClass} />
            </Field>
            <Field label="Strength / dosage form" htmlFor={`${prefix}-strength`} error={errors.strength}>
              <Input id={`${prefix}-strength`} name="strength" placeholder="500mg tablet" defaultValue={item?.strength ?? ""} className={controlClass} />
            </Field>
            <Field label="Manufacturer" htmlFor={`${prefix}-manufacturer`} error={errors.manufacturer}>
              <Input id={`${prefix}-manufacturer`} name="manufacturer" defaultValue={item?.manufacturer ?? ""} className={controlClass} />
            </Field>
            <Field label="Batch number" htmlFor={`${prefix}-batchNumber`} error={errors.batchNumber}>
              <Input id={`${prefix}-batchNumber`} name="batchNumber" defaultValue={item?.batch_number ?? ""} className={controlClass} />
            </Field>
            <Field label="Expiry date" htmlFor={`${prefix}-expiryDate`} error={errors.expiryDate}>
              <Input id={`${prefix}-expiryDate`} name="expiryDate" type="date" defaultValue={item?.expiry_date ?? ""} className={controlClass} />
            </Field>
            <Field label="Category" htmlFor={`${prefix}-category`} error={errors.category}>
              <Input id={`${prefix}-category`} name="category" list={`${prefix}-categories`} defaultValue={item?.category ?? ""} className={controlClass} />
              <datalist id={`${prefix}-categories`}>
                {options.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
            </Field>
            <Field label="Purchase price (PKR)" htmlFor={`${prefix}-purchasePrice`} error={errors.purchasePrice}>
              <Input id={`${prefix}-purchasePrice`} name="purchasePrice" type="number" min="0" step="0.01" required defaultValue={item?.purchase_price ?? 0} className={controlClass} />
            </Field>
            <Field label="Selling price (PKR)" htmlFor={`${prefix}-sellingPrice`} error={errors.sellingPrice}>
              <Input id={`${prefix}-sellingPrice`} name="sellingPrice" type="number" min="0" step="0.01" required defaultValue={item?.selling_price ?? 0} className={controlClass} />
            </Field>
            {item ? (
              <p className="text-sm text-muted-foreground sm:col-span-2">Current stock: {item.quantity}</p>
            ) : (
              <Field label="Opening quantity" htmlFor={`${prefix}-quantity`} error={errors.quantity}>
                <Input id={`${prefix}-quantity`} name="quantity" type="number" min="0" step="1" required defaultValue={0} className={controlClass} />
              </Field>
            )}
            <Field label="Minimum stock level" htmlFor={`${prefix}-minStock`} error={errors.minStock} hint="Rows at or below this level are highlighted.">
              <Input id={`${prefix}-minStock`} name="minStock" type="number" min="0" step="1" required defaultValue={item?.min_stock ?? 0} className={controlClass} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending} className="h-10">
              {pending ? "Saving..." : item ? "Save changes" : "Add item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function StockDialog({ kind, item }: { kind: ItemKind; item: InventoryItem }) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(adjustInventoryStock, idleState)
  useActionFeedback(state, () => setOpen(false))
  const errors = state.fieldErrors ?? {}

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Adjust stock for ${item.name}`} />}>
        <SlidersHorizontal />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adjust stock</DialogTitle>
          <DialogDescription>
            {item.name} currently has {item.quantity} in stock. This writes a reason into the stock log.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="grid gap-4">
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={item.id} />
          <Field label="Direction" htmlFor={`direction-${item.id}`} error={errors.direction}>
            <NativeSelect id={`direction-${item.id}`} name="direction" defaultValue="add">
              <option value="add">Add stock</option>
              <option value="remove">Remove stock</option>
            </NativeSelect>
          </Field>
          <Field label="Quantity" htmlFor={`amount-${item.id}`} error={errors.amount}>
            <Input id={`amount-${item.id}`} name="amount" type="number" min="1" step="1" required className={controlClass} />
          </Field>
          <Field label="Reason" htmlFor={`reason-${item.id}`} error={errors.reason}>
            <Input id={`reason-${item.id}`} name="reason" required minLength={3} placeholder="Received from supplier" className={controlClass} />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={pending} className="h-10">
              {pending ? "Updating..." : "Update stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeleteItemButton({ kind, item }: { kind: ItemKind; item: InventoryItem }) {
  const [state, action, pending] = useActionState(deleteInventoryItem, idleState)
  useActionFeedback(state)

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Delete ${item.name}`} />}>
        <Trash2 />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {item.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes it from inventory. Past invoices keep the printed name. Stock already sold is not returned.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {state.status === "error" && state.message ? <p className="text-sm text-destructive">{state.message}</p> : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form action={action}>
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="id" value={item.id} />
            <AlertDialogAction type="submit" variant="destructive" disabled={pending}>
              {pending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
