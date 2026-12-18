"use client"

import { useState } from "react"
import { useActionState } from "react"
import { Pencil, Trash2 } from "lucide-react"

import { deletePatient, savePatient } from "@/actions/patients"
import { Field, NativeSelect } from "@/components/clinic/fields"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { idleState } from "@/lib/action-state"
import type { Patient } from "@/lib/types"

export function PatientDialog({ patient }: { patient?: Patient }) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(savePatient, idleState)
  useActionFeedback(state, () => setOpen(false))
  const errors = state.fieldErrors ?? {}
  const prefix = patient?.id ?? "new-patient"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={patient ? <Button variant="outline" className="h-10" /> : <Button className="h-10" />}>
        {patient ? (
          <>
            <Pencil />
            Edit
          </>
        ) : (
          "Add patient"
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{patient ? "Edit patient" : "Add patient"}</DialogTitle>
          <DialogDescription>Contact details stay on the patient record and are copied onto each invoice.</DialogDescription>
        </DialogHeader>
        <form action={action} className="grid max-h-[65vh] gap-4 overflow-y-auto pr-1">
          {patient ? <input type="hidden" name="id" value={patient.id} /> : null}
          <Field label="Name" htmlFor={`${prefix}-name`} error={errors.name}>
            <Input id={`${prefix}-name`} name="name" required defaultValue={patient?.name} className="h-10" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" htmlFor={`${prefix}-phone`} error={errors.phone}>
              <Input id={`${prefix}-phone`} name="phone" defaultValue={patient?.phone ?? ""} className="h-10" />
            </Field>
            <Field label="Age" htmlFor={`${prefix}-age`} error={errors.age}>
              <Input id={`${prefix}-age`} name="age" type="number" min="0" max="130" defaultValue={patient?.age ?? ""} className="h-10" />
            </Field>
          </div>
          <Field label="Gender" htmlFor={`${prefix}-gender`} error={errors.gender}>
            <NativeSelect id={`${prefix}-gender`} name="gender" defaultValue={patient?.gender ?? ""}>
              <option value="">Not specified</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </NativeSelect>
          </Field>
          <Field label="Address" htmlFor={`${prefix}-address`} error={errors.address}>
            <Input id={`${prefix}-address`} name="address" defaultValue={patient?.address ?? ""} className="h-10" />
          </Field>
          <Field label="Notes" htmlFor={`${prefix}-notes`} error={errors.notes}>
            <Textarea id={`${prefix}-notes`} name="notes" defaultValue={patient?.notes ?? ""} rows={3} />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={pending} className="h-10">
              {pending ? "Saving..." : patient ? "Save changes" : "Add patient"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeletePatientButton({ patientId, patientName }: { patientId: string; patientName: string }) {
  const [state, action, pending] = useActionState(deletePatient, idleState)
  useActionFeedback(state)

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" className="h-10" />}>
        <Trash2 />
        Delete
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {patientName}?</AlertDialogTitle>
          <AlertDialogDescription>
            Past invoices stay in the ledger and keep the customer name. They will no longer link to this patient record.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {state.message && state.status === "error" ? <p className="text-sm text-destructive">{state.message}</p> : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <form action={action}>
            <input type="hidden" name="id" value={patientId} />
            <AlertDialogAction type="submit" variant="destructive" disabled={pending}>
              {pending ? "Deleting..." : "Delete patient"}
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
