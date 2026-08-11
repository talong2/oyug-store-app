import { supabase } from "@/sync/supabase"

type SessionData = { userId: number; authUserId: string; fullName: string } | null

let cachedSession: SessionData = null
let sessionPromise: Promise<SessionData> | null = null
let initialized = false

async function fetchSession(): Promise<SessionData> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return null

  const { data: userRow, error } = await supabase
    .from('users')
    .select('id, full_name')
    .eq('auth_user_id', session.user.id)
    .single()

  if (error || !userRow) return null

  return { userId: userRow.id, authUserId: session.user.id, fullName: userRow.full_name }
}

// Call this once at app startup (e.g. in main.tsx)
export function initAuthListener() {
  if (initialized) return
  initialized = true

  // Prime the cache immediately
  sessionPromise = fetchSession().then((s) => {
    cachedSession = s
    return s
  })

  // Keep cache in sync with auth changes (login/logout/token refresh)
  supabase.auth.onAuthStateChange((_event, session) => {
    sessionPromise = (session ? fetchSession() : Promise.resolve(null)).then((s) => {
      cachedSession = s
      return s
    })
  })
}

// beforeLoad calls this — fast after first load, no repeated DB hits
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
      username: username,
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
  await supabase.auth.signOut()
}