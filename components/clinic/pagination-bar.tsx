import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { PAGE_SIZE } from "@/lib/types"
import { cn } from "@/lib/utils"

export function PaginationBar({
  page,
  total,
  hrefFor,
}: {
  page: number
  total: number
  hrefFor: (page: number) => string
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  if (total <= PAGE_SIZE) return null

  return (
    <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm">
      <p className="text-muted-foreground">
        Page {Math.min(page, pages)} of {pages}
      </p>
      <div className="flex gap-2">
        <Link
          href={hrefFor(Math.max(1, page - 1))}
          aria-disabled={page <= 1}
          className={cn(buttonVariants({ variant: "outline" }), page <= 1 && "pointer-events-none opacity-50")}
        >
          Previous
        </Link>
        <Link
          href={hrefFor(Math.min(pages, page + 1))}
          aria-disabled={page >= pages}
          className={cn(buttonVariants({ variant: "outline" }), page >= pages && "pointer-events-none opacity-50")}
        >
          Next
        </Link>
      </div>
    </div>
  )
}
