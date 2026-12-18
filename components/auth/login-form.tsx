"use client"

import { useActionState, useState } from "react"

import { signIn } from "@/actions/auth"
import { Field } from "@/components/clinic/fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { idleState } from "@/lib/action-state"

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [signInState, signInAction, signingIn] = useActionState(signIn, idleState)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  return (
    <form action={signInAction} className="login-fields grid gap-5">
      <input type="hidden" name="next" value={nextPath} />
      <Field label="Email" htmlFor="sign-in-email" error={signInState.fieldErrors?.email}>
        <Input
          id="sign-in-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="h-10"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field label="Password" htmlFor="sign-in-password" error={signInState.fieldErrors?.password}>
        <Input
          id="sign-in-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
          className="h-10"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      {signInState.status === "error" && signInState.message ? (
        <p className="text-sm text-destructive">{signInState.message}</p>
      ) : null}
      <Button type="submit" className="mt-2 h-13" disabled={signingIn}>
        {signingIn ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  )
}
