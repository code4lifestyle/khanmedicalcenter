export type ActionState = {
  status: "idle" | "success" | "error"
  message?: string
  fieldErrors?: Record<string, string>
  nonce: number
}

export const idleState: ActionState = { status: "idle", nonce: 0 }

export function actionError(message: string, fieldErrors?: Record<string, string>): ActionState {
  return { status: "error", message, fieldErrors, nonce: Date.now() }
}

export function actionSuccess(message: string): ActionState {
  return { status: "success", message, nonce: Date.now() }
}
