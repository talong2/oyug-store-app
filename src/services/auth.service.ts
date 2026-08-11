// src/services/auth.service.ts
import { supabase } from "@/sync/supabase"

type SessionData = { userId: number; authUserId: string; fullName: string } | null

const CACHE_KEY = "oyug_session_cache"

let cachedSession: SessionData = null
let sessionPromise: Promise<SessionData> | null = null
let initialized = false

function readCache(): SessionData {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeCache(session: SessionData) {
  try {
    if (session) localStorage.setItem(CACHE_KEY, JSON.stringify(session))
    else localStorage.removeItem(CACHE_KEY)
  } catch {
    // ignore storage errors
  }
}

async function fetchSession(): Promise<SessionData> {
  const { data: { session } } = await supabase.auth.getSession()

  // No local Supabase session at all (e.g. never logged in, or explicitly
  // logged out) — this is the only case that should send her to /login.
  if (!session) {
    writeCache(null)
    return null
  }

  // We have a valid local Supabase session. Try to resolve the app-level
  // user row, but if that network call fails (offline at the store),
  // fall back to whatever we cached last time we were online — don't
  // punish her with a forced logout just because there's no signal.
  try {
    const { data: userRow, error } = await supabase
      .from('users')
      .select('id, full_name')
      .eq('auth_user_id', session.user.id)
      .single()

    if (error || !userRow) throw error ?? new Error("No user row")

    const resolved: SessionData = {
      userId: userRow.id,
      authUserId: session.user.id,
      fullName: userRow.full_name,
    }
    writeCache(resolved)
    return resolved
  } catch {
    const cached = readCache()
    // Only trust the cache if it matches the currently-logged-in auth user
    if (cached && cached.authUserId === session.user.id) return cached
    return null
  }
}

export function initAuthListener() {
  if (initialized) return
  initialized = true

  sessionPromise = fetchSession().then((s) => {
    cachedSession = s
    return s
  })

  supabase.auth.onAuthStateChange((_event, session) => {
    sessionPromise = (session ? fetchSession() : Promise.resolve(null)).then((s) => {
      cachedSession = s
      return s
    })
  })
}

export async function getSession(): Promise<SessionData> {
  if (sessionPromise) return sessionPromise
  sessionPromise = fetchSession().then((s) => {
    cachedSession = s
    return s
  })
  return sessionPromise
}

export function getCachedSession(): SessionData {
  return cachedSession
}

export async function login(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.message)
}

export async function signup(
  email: string,
  password: string,
  fullName: string,
  username: string,
) {
  const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
  if (signUpError) throw new Error(signUpError.message)
  if (!data.user) throw new Error('Signup failed — no user returned')

  const { error: insertError } = await supabase
    .from('users')
    .insert({
      auth_user_id: data.user.id,
      full_name: fullName,
      username,
      password_hash: '',
      is_active: true,
    })

  if (insertError) {
    await supabase.auth.signOut()
    throw new Error(`Account created but profile failed: ${insertError.message}`)
  }
}

export async function logout() {
  cachedSession = null
  sessionPromise = Promise.resolve(null)
  writeCache(null)
  await supabase.auth.signOut()
}