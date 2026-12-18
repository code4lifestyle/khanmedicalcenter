"use server"

import { redirect } from "next/navigation"

import { actionError, type ActionState } from "@/lib/action-state"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"
import { signInSchema, zodFieldErrors } from "@/lib/validators"

export async function signIn(_state: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return actionError("Add your Supabase keys before signing in.")

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })
  if (!parsed.success) return actionError("Check the highlighted fields.", zodFieldErrors(parsed.error))

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return actionError(authErrorMessage(error.message))

  const next = String(formData.get("next") ?? "")
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard")
}

function authErrorMessage(message: string) {
  if (message === "fetch failed") {
    return "Could not reach Supabase. Check the project URL and that the project is online."
  }
  return message
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient()
    await supabase.auth.signOut()
  }
  redirect("/login")
}
