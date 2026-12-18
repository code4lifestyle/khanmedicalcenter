"use client"

import { useEffect, useRef } from "react"
import { toast } from "sonner"

import type { ActionState } from "@/lib/action-state"

export function useActionFeedback(state: ActionState, onSuccess?: () => void) {
  const seen = useRef(0)

  useEffect(() => {
    if (!state.nonce || state.nonce === seen.current) return
    seen.current = state.nonce
    if (state.status === "success") {
      toast.success(state.message ?? "Saved")
      onSuccess?.()
    } else if (state.status === "error" && state.message) {
      toast.error(state.message)
    }
  }, [state, onSuccess])
}
