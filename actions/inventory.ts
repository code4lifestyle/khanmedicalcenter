"use server"

import { requireUser } from "@/lib/auth"
import { actionError, actionSuccess, type ActionState } from "@/lib/action-state"
import { inventoryPath } from "@/lib/catalog"
import { blankToNull, tableFor } from "@/lib/format"
import { revalidateClinic } from "@/lib/revalidate"
import type { ItemKind } from "@/lib/types"
import { inventorySchema, stockSchema, zodFieldErrors } from "@/lib/validators"

function readKind(value: FormDataEntryValue | null): ItemKind | null {
  return value === "medicine" || value === "material" ? value : null
}

export async function saveInventoryItem(_state: ActionState, formData: FormData): Promise<ActionState> {
  const kind = readKind(formData.get("kind"))
  if (!kind) return actionError("Unknown inventory type.")

  const parsed = inventorySchema.safeParse({
    name: formData.get("name"),
    genericName: formData.get("genericName"),
    brand: formData.get("brand"),
    strength: formData.get("strength"),
    manufacturer: formData.get("manufacturer"),
    batchNumber: formData.get("batchNumber"),
    expiryDate: formData.get("expiryDate"),
    purchasePrice: formData.get("purchasePrice"),
    sellingPrice: formData.get("sellingPrice"),
    quantity: formData.get("quantity") ?? 0,
    minStock: formData.get("minStock"),
    category: formData.get("category"),
  })
  if (!parsed.success) return actionError("Check the highlighted fields.", zodFieldErrors(parsed.error))

  const { supabase, user } = await requireUser()
  const id = String(formData.get("id") ?? "")
  const payload = {
    name: parsed.data.name,
    generic_name: blankToNull(parsed.data.genericName),
    brand: blankToNull(parsed.data.brand),
    strength: blankToNull(parsed.data.strength),
    manufacturer: blankToNull(parsed.data.manufacturer),
    batch_number: blankToNull(parsed.data.batchNumber),
    expiry_date: parsed.data.expiryDate || null,
    purchase_price: parsed.data.purchasePrice,
    selling_price: parsed.data.sellingPrice,
    min_stock: parsed.data.minStock,
    category: blankToNull(parsed.data.category),
  }

  if (id) {
    const { error } = await supabase.from(tableFor(kind)).update(payload).eq("id", id)
    if (error) return actionError(error.message)
    revalidateClinic()
    return actionSuccess("Item updated.")
  }

  const { data, error } = await supabase
    .from(tableFor(kind))
    .insert({ ...payload, quantity: 0 })
    .select("id")
    .single()
  if (error || !data) return actionError(error?.message ?? "Could not save the item.")

  if (parsed.data.quantity > 0) {
    const adjustment = await supabase.rpc("adjust_stock", {
      p_kind: kind,
      p_item_id: data.id,
      p_delta: parsed.data.quantity,
      p_reason: `Opening stock recorded by ${user.name}`,
    })
    if (adjustment.error) {
      return actionError(`The item was saved, but opening stock was not applied. ${adjustment.error.message}`)
    }
  }

  revalidateClinic()
  return actionSuccess(`${kind === "medicine" ? "Medicine" : "Material"} added.`)
}

export async function adjustInventoryStock(_state: ActionState, formData: FormData): Promise<ActionState> {
  const kind = readKind(formData.get("kind"))
  if (!kind) return actionError("Unknown inventory type.")

  const parsed = stockSchema.safeParse({
    id: formData.get("id"),
    amount: formData.get("amount"),
    direction: formData.get("direction"),
    reason: formData.get("reason"),
  })
  if (!parsed.success) return actionError("Check the highlighted fields.", zodFieldErrors(parsed.error))

  const { supabase } = await requireUser()
  const delta = parsed.data.direction === "remove" ? -parsed.data.amount : parsed.data.amount
  const { error } = await supabase.rpc("adjust_stock", {
    p_kind: kind,
    p_item_id: parsed.data.id,
    p_delta: delta,
    p_reason: parsed.data.reason,
  })
  if (error) return actionError(error.message)

  revalidateClinic()
  return actionSuccess(parsed.data.direction === "remove" ? "Stock removed." : "Stock added.")
}

export async function deleteInventoryItem(_state: ActionState, formData: FormData): Promise<ActionState> {
  const kind = readKind(formData.get("kind"))
  const id = String(formData.get("id") ?? "")
  if (!kind || !id) return actionError("Missing item.")

  const { supabase, user } = await requireUser()
  if (user.role !== "admin") return actionError("Only an admin can delete inventory.")

  const { error } = await supabase.from(tableFor(kind)).delete().eq("id", id)
  if (error) return actionError(error.message)

  revalidateClinic([inventoryPath(kind)])
  return actionSuccess("Item deleted. Past invoices keep the printed name.")
}
