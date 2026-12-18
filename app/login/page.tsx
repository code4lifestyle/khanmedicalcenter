import { Suspense } from "react"
import Link from "next/link"

import { LoginForm } from "@/components/auth/login-form"
import { BrandMark, brandName } from "@/components/brand/logo"
import { SetupScreen } from "@/components/clinic/setup-screen"
import { ThemeToggle } from "@/components/theme-toggle"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { isSupabaseConfigured } from "@/lib/supabase/config"

export const metadata = { title: "Sign in" }

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  if (!isSupabaseConfigured()) return <SetupScreen />

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-sm">
          <BrandMark />
          {brandName}
        </Link>
        <ThemeToggle />
      </div>
      <Card className="glass-panel">
        <CardHeader>
          <CardTitle>Medicine desk</CardTitle>
          <CardDescription>Sign in with the email and password for this inventory.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<p className="text-sm text-muted-foreground">Loading sign in…</p>}>
            <LoginGate searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  )
}

async function LoginGate({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const value = params.next
  const next = Array.isArray(value) ? value[0] : value
  const nextPath = next && next.startsWith("/") && !next.startsWith("//") && !next.includes("://") ? next : "/dashboard"
  return <LoginForm nextPath={nextPath} />
}
