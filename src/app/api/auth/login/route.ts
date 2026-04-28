import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { verifyPassword, setSessionCookie } from '@/lib/auth'
import { SessionUser } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password are required' }, { status: 400 })
    }

    const supabase = createAdminClient()

    const { data: user, error } = await supabase
      .from('users')
      .select('id, username, email, password, full_name, role, phone_number, facebook_profile, gcash_number')
      .eq('username', username)
      .single()

    if (error || !user) {
      return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 })
    }

    const passwordMatch = await verifyPassword(password, user.password)
    if (!passwordMatch) {
      return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 })
    }

    const sessionUser: SessionUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
    }

    await setSessionCookie(sessionUser)

    // Strip password before returning
    const { password: _p, ...safeUser } = user

    return NextResponse.json({ message: 'Login successful', user: safeUser })
  } catch (err) {
    console.error('Login exception:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
