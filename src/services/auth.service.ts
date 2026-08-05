import { supabase } from "@/sync/supabase"

export async function getSession(): Promise<{ userId: number; authUserId: string } | null> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return null

  const { data: userRow, error } = await supabase
    .from('users')
    .select('id')
    .eq('auth_user_id', session.user.id)
    .single()

  if (error || !userRow) return null

  return { userId: userRow.id, authUserId: session.user.id }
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
      auth_user_id: data.user.id, // 👈 the link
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
  await supabase.auth.signOut()
}