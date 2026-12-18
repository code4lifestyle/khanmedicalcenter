"use server"

import { redirect } from "next/navigation"

import { requireUser } from "@/lib/auth"
import { actionError, actionSuccess, type ActionState } from "@/lib/action-state"
import { blankToNull } from "@/lib/format"
import { revalidateClinic } from "@/lib/revalidate"
import { patientSchema, zodFieldErrors } from "@/lib/validators"

export async function savePatient(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = patientSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    age: formData.get("age"),
    gender: formData.get("gender") ?? "",
    address: formData.get("address"),
    notes: formData.get("notes"),
  })
  if (!parsed.success) return actionError("Check the highlighted fields.", zodFieldErrors(parsed.error))

  const { supabase } = await requireUser()
  const id = String(formData.get("id") ?? "")
  const payload = {
    name: parsed.data.name,
    phone: blankToNull(parsed.data.phone),
    age: parsed.data.age === "" ? null : Number(parsed.data.age),
    gender: parsed.data.gender || null,
    address: blankToNull(parsed.data.address),
    notes: blankToNull(parsed.data.notes),
  }

  if (id) {
    const { error } = await supabase.from("patients").update(payload).eq("id", id)
    if (error) return actionError(error.message)
    revalidateClinic([`/patients/${id}`])
    return actionSuccess("Patient updated.")
  }

  const { error } = await supabase.from("patients").insert(payload)
  if (error) return actionError(error.message)
  revalidateClinic()
  return actionSuccess("Patient added.")
}

export async function deletePatient(_state: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id") ?? "")
  const { supabase, user } = await requireUser()
  if (user.role !== "admin") return actionError("Only an admin can delete patients.")

  const { error } = await supabase.from("patients").delete().eq("id", id)
  if (error) return actionError(error.message)

  revalidateClinic()
  redirect("/patients")
}
