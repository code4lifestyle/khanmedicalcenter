import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function NotFound() {
  return (
    <Card className="glass-panel mx-auto max-w-lg">
      <CardHeader>
        <CardTitle>Record not found</CardTitle>
        <CardDescription>It may have been deleted, or the link is out of date.</CardDescription>
      </CardHeader>
      <CardContent>
        <Link href="/dashboard" className={buttonVariants()}>
          Back to dashboard
        </Link>
      </CardContent>
    </Card>
  )
}
