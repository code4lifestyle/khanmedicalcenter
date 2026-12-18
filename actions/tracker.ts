"use server"

import { redirect } from "next/navigation"

import { requireUser } from "@/lib/auth"
import { actionError, actionSuccess, type ActionState } from "@/lib/action-state"
import { clinicClock } from "@/lib/clock"
import { roundMoney } from "@/lib/format"
import { revalidateClinic } from "@/lib/revalidate"
import { LOW_STOCK_DEFAULT } from "@/lib/tracker"
import { medicineSchema, saleSchema, zodFieldErrors } from "@/lib/validators"

export async function saveMedicine(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = medicineSchema.safeParse({
    name: formData.get("name"),
    purchasePrice: formData.get("purchasePrice"),
    sellingPrice: formData.get("sellingPrice"),
    quantity: formData.get("quantity"),
    expiryDate: formData.get("expiryDate") ?? "",
  })
  if (!parsed.success) return actionError("Check the highlighted fields.", zodFieldErrors(parsed.error))

  const { supabase } = await requireUser()
  const id = String(formData.get("id") ?? "")
  const payload = {
    name: parsed.data.name,
    purchase_price: parsed.data.purchasePrice,
    selling_price: parsed.data.sellingPrice,
    expiry_date: parsed.data.expiryDate || null,
  }

  if (id) {
    const current = await supabase.from("medicines").select("quantity").eq("id", id).maybeSingle()
    if (current.error || !current.data) return actionError(current.error?.message ?? "Medicine not found.")

    const { error } = await supabase.from("medicines").update(payload).eq("id", id)
    if (error) return actionError(error.message)

    const delta = parsed.data.quantity - current.data.quantity
    if (delta !== 0) {
      const adjustment = await supabase.rpc("adjust_stock", {
        p_kind: "medicine",
        p_item_id: id,
        p_delta: delta,
        p_reason: "Stock updated from the medicine form",
      })
      if (adjustment.error) return actionError(`Details were saved, but stock was not changed. ${adjustment.error.message}`)
    }

    revalidateClinic()
    return actionSuccess("Medicine updated.")
  }

  const { data, error } = await supabase
    .from("medicines")
    .insert({ ...payload, quantity: 0, min_stock: LOW_STOCK_DEFAULT })
    .select("id")
    .single()
  if (error || !data) return actionError(error?.message ?? "Could not add the medicine.")

  if (parsed.data.quantity > 0) {
    const adjustment = await supabase.rpc("adjust_stock", {
      p_kind: "medicine",
      p_item_id: data.id,
      p_delta: parsed.data.quantity,
      p_reason: "Opening stock",
    })
    if (adjustment.error) return actionError(`The medicine was added, but stock was not applied. ${adjustment.error.message}`)
  }

  revalidateClinic()
  return actionSuccess("Medicine added.")
}

export async function deleteMedicine(_state: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id") ?? "")
  const { supabase, user } = await requireUser()
  if (user.role !== "admin") return actionError("Only an admin can delete a medicine.")

  const { error } = await supabase.from("medicines").delete().eq("id", id)
  if (error) return actionError(error.message)
  revalidateClinic()
  return actionSuccess("Medicine deleted.")
}

export async function recordSale(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = saleSchema.safeParse({
    medicineId: formData.get("medicineId"),
    quantity: formData.get("quantity"),
  })
  if (!parsed.success) return actionError(parsed.error.issues[0]?.message ?? "Check the sale.", zodFieldErrors(parsed.error))

  const typedPrice = String(formData.get("sellPrice") ?? "").trim()
  const { supabase, user } = await requireUser()
  const medicine = await supabase
    .from("medicines")
    .select("id, name, purchase_price, selling_price, quantity")
    .eq("id", parsed.data.medicineId)
    .maybeSingle()

  if (medicine.error || !medicine.data) return actionError(medicine.error?.message ?? "Medicine not found.")
  if (medicine.data.quantity < parsed.data.quantity) {
    return actionError(`Only ${medicine.data.quantity} in stock for ${medicine.data.name}.`)
  }

  const sellPrice = typedPrice === "" ? Number(medicine.data.selling_price) : Number(typedPrice)
  if (!Number.isFinite(sellPrice) || sellPrice < 0) return actionError("Enter a valid sell price.")

  const lineTotal = roundMoney(sellPrice * parsed.data.quantity)
  const profit = roundMoney((sellPrice - Number(medicine.data.purchase_price)) * parsed.data.quantity)
  const clock = await clinicClock()
  const prefix = `KM-${clock.today.replaceAll("-", "")}-`
  const latest = await supabase
    .from("bills")
    .select("bill_number")
    .like("bill_number", `${prefix}%`)
    .order("bill_number", { ascending: false })
    .limit(1)
  if (latest.error) return actionError(latest.error.message)

  const previous = Number(latest.data?.[0]?.bill_number.split("-").at(-1))
  const billNumber = `${prefix}${String((Number.isFinite(previous) ? previous : 0) + 1).padStart(4, "0")}`

  const stock = await supabase.rpc("adjust_stock", {
    p_kind: "medicine",
    p_item_id: parsed.data.medicineId,
    p_delta: -parsed.data.quantity,
    p_reason: `Sale ${billNumber}`,
  })
  if (stock.error) return actionError(stock.error.message)

  const restore = async () => {
    await supabase.rpc("adjust_stock", {
      p_kind: "medicine",
      p_item_id: parsed.data.medicineId,
      p_delta: parsed.data.quantity,
      p_reason: `Sale ${billNumber} reversed`,
    })
  }

  const bill = await supabase
    .from("bills")
    .insert({
      bill_number: billNumber,
      customer_name: "Counter sale",
      subtotal: lineTotal,
      discount: 0,
      tax: 0,
      grand_total: lineTotal,
      status: "paid",
      notes: `profit=${profit.toFixed(2)}`,
      created_by: user.id,
    })
    .select("id")
    .single()

  if (bill.error || !bill.data) {
    await restore()
    return actionError(bill.error?.message ?? "The bill was not saved.")
  }

  const item = await supabase.from("bill_items").insert({
    bill_id: bill.data.id,
    item_kind: "medicine",
    item_id: parsed.data.medicineId,
    item_name: medicine.data.name,
    quantity: parsed.data.quantity,
    unit_price: sellPrice,
    line_total: lineTotal,
  })

  if (item.error) {
    await supabase.from("bills").delete().eq("id", bill.data.id)
    await restore()
    return actionError(item.error.message)
  }

  revalidateClinic([`/sales/${bill.data.id}`])
  redirect(`/sales/${bill.data.id}?print=1`)
}
