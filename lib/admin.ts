"use client"

import { ApiError, apiFetch } from "./api"

const TOKEN_KEY = "ziri_admin_token"
export const SIGNED_OUT_EVENT = "ziri:signed-out"

export function getToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? ""
  } catch {
    return ""
  }
}

export function setToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage blocked: staff will need to sign in again after a reload.
  }
}

/** API call made as the signed-in staff member. */
export async function adminFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set("Authorization", `Bearer ${getToken()}`)
  try {
    return await apiFetch<T>(path, { ...options, headers })
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      setToken("")
      window.dispatchEvent(new Event(SIGNED_OUT_EVENT))
    }
    throw err
  }
}

export async function uploadImage(file: File): Promise<string> {
  const body = new FormData()
  body.append("file", file)
  return (await adminFetch<{ url: string }>("/upload/", { method: "POST", body })).url
}

// Set by editors with unsaved work, checked before the sidebar navigates away.
let unsaved = false
export const setUnsaved = (value: boolean) => {
  unsaved = value
}
export const mayLeave = () => !unsaved || window.confirm("Leave without saving your changes?")
