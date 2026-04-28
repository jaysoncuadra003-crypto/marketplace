import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { hashPassword, setSessionCookie } from '@/lib/auth'
import { SessionUser, UserRole } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { username, email, password, full_name, role, phone_number, facebook_profile, gcash_number } = body

    if (!username || !email || !password) {
      return NextResponse.json({ error: 'Username, email and password are required' }, { status: 400 })
    }

    const supabase = createAdminClient()

    // Check username exists (mirrors UserService.registerUser)
    const { data: existingUsername } = await supabase
      .from('users')
      .select('id')
      .eq('username', username)
      .single()

    if (existingUsername) {
      return NextResponse.json({ error: 'Username already exists' }, { status: 400 })
    }

    // Check email exists
    const { data: existingEmail } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single()

    if (existingEmail) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 400 })
    }

    const hashedPassword = await hashPassword(password)

    const { data: newUser, error } = await supabase
      .from('users')
      .insert({
        username,
        email,
        password: hashedPassword,
        full_name: full_name || null,
        role: (role as UserRole) || 'BUYER',
        phone_number: phone_number || null,
        facebook_profile: facebook_profile || null,
        gcash_number: gcash_number || null,
      })
      .select('id, username, email, full_name, role, phone_number, facebook_profile, gcash_number, created_at')
      .single()

    if (error || !newUser) {
      console.error('Register error:', error)
      return NextResponse.json({ error: 'Registration failed' }, { status: 500 })
    }

    const sessionUser: SessionUser = {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      role: newUser.role,
      full_name: newUser.full_name,
    }

    await setSessionCookie(sessionUser)

    return NextResponse.json(
      { message: 'Registration successful', user: newUser },
      { status: 201 }
    )
  } catch (err) {
    console.error('Register exception:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
