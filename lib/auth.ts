import "server-only"

import { io } from "next/cache"
import { redirect } from "next/navigation"

import type { CurrentUser, Role } from "@/lib/types"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { createClient } from "@/lib/supabase/server"

export async function requireUser() {
  await io()
  if (!isSupabaseConfigured()) redirect("/login")

  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  const authUser = data.user
  if (!authUser) redirect("/login")

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", authUser.id)
    .maybeSingle()

  if (!profile) redirect("/login")

  const role = profile.role as Role
  const email = authUser.email ?? ""
  const meta = authUser.user_metadata ?? {}
  const metaName = textValue(meta.full_name) || textValue(meta.name)
  const profileName = textValue(profile.full_name)
  const emailName = email.split("@")[0] ?? ""
  const name = [metaName, profileName, emailName].find((value) => value && !isRoleLabel(value, role)) || email || "Signed in"

  const user: CurrentUser = {
    id: profile.id,
    email,
    name,
    role,
  }

  return { supabase, user }
}

export async function getCurrentUser() {
  const { user } = await requireUser()
  return user
}

function textValue(value: unknown) {
  return typeof value === "string" ? value.trim() : ""
}

function isRoleLabel(value: string, role: string) {
  const label = value.trim().toLowerCase()
  return label === role || label === "admin" || label === "staff"
}
