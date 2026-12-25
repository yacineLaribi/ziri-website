"use client"

import Link from "next/link"
import { useState } from "react"
import { Mark } from "@/components/brand/logo"
import { button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/field"
import { setToken } from "@/lib/admin"
import { apiFetch, errorMessage } from "@/lib/api"

export function Login({ onSignIn }: { onSignIn: (username: string) => void }) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      const res = await apiFetch<{ token: string; username: string }>("/auth/login/", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      })
      setToken(res.token)
      onSignIn(res.username)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="on-night hidden flex-col items-center justify-center bg-night text-chalk lg:flex">
        <Mark draw className="h-40 overflow-visible text-gold" />
        <p className="mt-10 font-display font-semibold tracking-tight text-2xl">Born under the Algerian moon</p>
      </div>
      <div className="flex flex-col items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div className="mb-8">
            <p className="eyebrow text-gold-deep">Ziri atelier</p>
            <h1 className="display mt-2 text-4xl">Sign in</h1>
          </div>
          <Field label="Username" htmlFor="username">
            <Input
              id="username"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <Field label="Password" htmlFor="password">
            <Input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error && (
            <p role="alert" className="text-sm text-star">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className={button({ size: "lg", className: "w-full" })}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <Link href="/" className="block text-center text-sm text-muted underline underline-offset-4">
            Back to the store
          </Link>
        </form>
      </div>
    </main>
  )
}
