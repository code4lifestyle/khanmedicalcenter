import { BrandMark, brandName } from "@/components/brand/logo"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function SetupScreen() {
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl items-center px-4 py-12">
      <Card className="glass-panel w-full">
        <CardHeader>
          <BrandMark className="mb-2 size-11" />
          <CardTitle className="text-xl">Connect Supabase to open the desk</CardTitle>
          <CardDescription>
            {brandName} stores inventory and sales in your own Postgres database with row level security.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <ol className="grid list-decimal gap-2 pl-5 text-muted-foreground">
            <li>Create a project at supabase.com and copy the project URL and anon key.</li>
            <li>
              Add them to <code className="text-foreground">.env.local</code> using <code className="text-foreground">.env.example</code>.
            </li>
            <li>
              In the Supabase SQL editor, run <code className="text-foreground">supabase/schema.sql</code>, then{" "}
              <code className="text-foreground">supabase/seed.sql</code>.
            </li>
            <li>Restart the dev server, then sign in with an existing account.</li>
          </ol>
        </CardContent>
      </Card>
    </main>
  )
}
