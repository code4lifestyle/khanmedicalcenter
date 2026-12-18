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

  const user: CurrentUser = {
    id: profile.id,
    email: authUser.email ?? "",
    name: profile.full_name,
    role: profile.role as Role,
  }

  return { supabase, user }
}

export async function getCurrentUser() {
  const { user } = await requireUser()
  return user
}
