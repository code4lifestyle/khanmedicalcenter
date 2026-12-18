"use server"

import { redirect } from "next/navigation"

import { requireUser } from "@/lib/auth"
import { actionError, actionSuccess, type ActionState } from "@/lib/action-state"
import { blankToNull } from "@/lib/format"
import { revalidateClinic } from "@/lib/revalidate"
import type { ItemKind } from "@/lib/types"
import { billSchema, zodFieldErrors } from "@/lib/validators"

export async function createBill(_state: ActionState, formData: FormData): Promise<ActionState> {
  let rawItems: unknown
  try {
    rawItems = JSON.parse(String(formData.get("items") ?? "[]"))
  } catch {
    return actionError("The bill items could not be read. Add them again.")
  }

  const parsed = billSchema.safeParse({
    patientId: String(formData.get("patientId") ?? ""),
    customerName: formData.get("customerName"),
    discount: formData.get("discount") || 0,
    taxPercent: formData.get("taxPercent") || 0,
    status: formData.get("status"),
    notes: formData.get("notes"),
    items: rawItems,
  })
  if (!parsed.success) return actionError(parsed.error.issues[0]?.message ?? "Check the bill.", zodFieldErrors(parsed.error))

  const merged = new Map<string, { kind: ItemKind; id: string; quantity: number }>()
  for (const item of parsed.data.items) {
    const key = `${item.kind}:${item.id}`
    const existing = merged.get(key)
    merged.set(key, {
      kind: item.kind,
      id: item.id,
      quantity: (existing?.quantity ?? 0) + item.quantity,
    })
  }

  const { supabase } = await requireUser()
  const { data, error } = await supabase.rpc("create_invoice", {
    p_patient_id: parsed.data.patientId || null,
    p_customer_name: blankToNull(parsed.data.customerName) ?? "",
    p_discount: parsed.data.discount,
    p_tax_percent: parsed.data.taxPercent,
    p_status: parsed.data.status,
    p_notes: blankToNull(parsed.data.notes) ?? "",
    p_items: [...merged.values()],
  })

  if (error) return actionError(error.message)

  const row = (Array.isArray(data) ? data[0] : data) as { id?: string } | null
  if (!row?.id) return actionError("The invoice was not created.")

  revalidateClinic([`/bills/${row.id}`])
  redirect(`/bills/${row.id}`)
}

export async function setBillStatus(_state: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id") ?? "")
  const status = formData.get("status")
  if (status !== "paid" && status !== "unpaid") return actionError("Choose paid or unpaid.")

  const { supabase } = await requireUser()
  const { error } = await supabase.from("bills").update({ status }).eq("id", id)
  if (error) return actionError(error.message)

  revalidateClinic([`/bills/${id}`])
  return actionSuccess(status === "paid" ? "Marked as paid." : "Marked as unpaid.")
}

export async function deleteBill(_state: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id") ?? "")
  const { supabase, user } = await requireUser()
  if (user.role !== "admin") return actionError("Only an admin can delete a bill.")

  const { error } = await supabase.from("bills").delete().eq("id", id)
  if (error) return actionError(error.message)

  revalidateClinic()
  redirect("/bills")
}
