import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth'

type Params = { params: Promise<{ id: string }> }

// GET /api/users/[id] — public profile (mirrors UserController.getUserById)
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('users')
    .select('id, username, email, full_name, role, phone_number, facebook_profile, gcash_number, created_at')
    .eq('id', id)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  return NextResponse.json(data)
}

// PUT /api/users/[id] — update profile (mirrors UserController.updateUser)
export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params
  const session = await getSession()

  if (!session) {
    return NextResponse.json({ error: 'Not logged in' }, { status: 401 })
  }

  if (session.id !== Number(id)) {
    return NextResponse.json({ error: 'You can only edit your own profile' }, { status: 403 })
  }

  const body = await request.json()
  const { full_name, phone_number, facebook_profile, gcash_number } = body

  const supabase = createAdminClient()

  const updates: Record<string, string | null> = {}
  if (full_name !== undefined)        updates.full_name = full_name
  if (phone_number !== undefined)     updates.phone_number = phone_number
  if (facebook_profile !== undefined) updates.facebook_profile = facebook_profile
  if (gcash_number !== undefined)     updates.gcash_number = gcash_number

  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', id)
    .select('id, username, email, full_name, role, phone_number, facebook_profile, gcash_number, created_at')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}
