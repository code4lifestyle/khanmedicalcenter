import "server-only"

import { revalidatePath } from "next/cache"

export function revalidateClinic(extra: string[] = []) {
  const paths = ["/dashboard", "/medicines", "/sales", "/materials", "/patients", "/bills", "/bills/new", "/reports", ...extra]
  for (const path of paths) revalidatePath(path)
}
