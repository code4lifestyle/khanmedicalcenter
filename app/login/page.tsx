import { Suspense } from "react"
import Link from "next/link"

import { LoginForm } from "@/components/auth/login-form"
import { BrandMark, brandName } from "@/components/brand/logo"
import { SetupScreen } from "@/components/clinic/setup-screen"
import { ThemeToggle } from "@/components/theme-toggle"
import { isSupabaseConfigured } from "@/lib/supabase/config"

export const metadata = { title: "Sign in" }

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  if (!isSupabaseConfigured()) return <SetupScreen />

  return (
    <main className="grid min-h-svh lg:grid-cols-[minmax(22rem,0.85fr)_1.15fr]">
      <section className="flex flex-col bg-primary px-6 py-6 text-primary-foreground sm:px-10 sm:py-8 lg:min-h-svh">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark onPrimary className="size-12" />
            <span>
              <span className="block text-lg">{brandName}</span>
              <span className="block text-sm text-primary-foreground/70">Pharmacy desk</span>
            </span>
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 flex-col justify-center py-10">
          <h1 className="max-w-md text-4xl tracking-wide sm:text-5xl">Sign in to the desk.</h1>
          <p className="mt-4 max-w-md text-base text-primary-foreground/80 sm:text-lg">
            Use the email and password for this pharmacy. The medicines, sales, and today’s result are on the other side.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center bg-background px-6 py-12 sm:px-10">
        <div className="w-full max-w-xl rounded-3xl bg-card px-6 py-8 shadow-[var(--shadow-neo)] sm:px-10 sm:py-12">
          <h2 className="text-2xl tracking-wide">Medicine desk</h2>
          <p className="mt-2 text-base text-muted-foreground">Email and password for this inventory.</p>
          <div className="mt-8">
            <Suspense fallback={<p className="text-sm text-muted-foreground">Loading sign in…</p>}>
              <LoginGate searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </section>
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
