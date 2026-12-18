"use client"

import { useActionState } from "react"
import { Printer, Trash2 } from "lucide-react"

import { deleteBill, setBillStatus } from "@/actions/bills"
import { useActionFeedback } from "@/components/clinic/use-action-feedback"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { idleState } from "@/lib/action-state"
import type { BillStatus } from "@/lib/types"

export function PrintButton() {
  return (
    <Button type="button" variant="outline" className="no-print h-10" onClick={() => window.print()}>
      <Printer />
      Print
    </Button>
  )
}

export function BillStatusButton({ id, status }: { id: string; status: BillStatus }) {
  const next = status === "paid" ? "unpaid" : "paid"
  const [state, action, pending] = useActionState(setBillStatus, idleState)
  useActionFeedback(state)

  return (
    <form action={action} className="no-print">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={next} />
      <Button type="submit" variant="outline" className="h-10" disabled={pending}>
        {pending ? "Saving..." : status === "paid" ? "Mark unpaid" : "Mark paid"}
      </Button>
      {state.status === "error" && state.message ? <p className="mt-1 text-xs text-destructive">{state.message}</p> : null}
    </form>
  )
}

export function DeleteBillButton({ id, billNumber }: { id: string; billNumber: string }) {
  const [state, action, pending] = useActionState(deleteBill, idleState)
  useActionFeedback(state)

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" className="no-print h-10" />}>
        <Trash2 />
        Delete
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {billNumber}?</AlertDialogTitle>
          <AlertDialogDescription>
            Sold quantities are returned to stock. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {state.status === "error" && state.message ? <p className="text-sm text-destructive">{state.message}</p> : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form action={action}>
            <input type="hidden" name="id" value={id} />
            <AlertDialogAction type="submit" variant="destructive" disabled={pending}>
              {pending ? "Deleting..." : "Delete bill"}
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
