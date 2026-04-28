import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth'

const PRODUCT_SELECT = `
  id, name, description, price, image_url, images,
  user_id, seller_name, seller_contact, gcash_number,
  status, category, like_count, created_at, updated_at,
  user:users!products_user_id_fkey(id, username, full_name, facebook_profile, gcash_number, phone_number)
`

type Params = { params: Promise<{ id: string }> }

// GET /api/products/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('id', id)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  }

  return NextResponse.json(data)
}

// PUT /api/products/[id] — update (mirrors ProductController.updateProduct)
export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not logged in' }, { status: 401 })

  const supabase = createAdminClient()

  // Verify ownership
  const { data: existing } = await supabase
    .from('products')
    .select('user_id')
    .eq('id', id)
    .single()

  if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  if (existing.user_id !== session.id) {
    return NextResponse.json({ error: 'You can only edit your own products' }, { status: 403 })
  }

  const body = await request.json()
  const { name, description, price, image_url, images, category } = body

  let finalImageUrl = image_url || null
  if (!finalImageUrl && images) {
    try {
      const arr = JSON.parse(images)
      if (Array.isArray(arr) && arr.length > 0) finalImageUrl = arr[0]
    } catch { /* ignore */ }
  }

  const { data, error } = await supabase
    .from('products')
    .update({ name, description, price: Number(price), image_url: finalImageUrl, images, category })
    .eq('id', id)
    .select(PRODUCT_SELECT)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// DELETE /api/products/[id]
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not logged in' }, { status: 401 })

  const supabase = createAdminClient()

  const { data: existing } = await supabase
    .from('products')
    .select('user_id')
    .eq('id', id)
    .single()

  if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  if (existing.user_id !== session.id) {
    return NextResponse.json({ error: 'You can only delete your own products' }, { status: 403 })
  }

  await supabase.from('products').delete().eq('id', id)
  return NextResponse.json({ message: 'Product deleted successfully' })
}

// PATCH /api/products/[id] — update status (sold/reserved) or like
export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params
  const session = await getSession()
  const supabase = createAdminClient()

  const body = await request.json()
  const { action } = body  // 'sold' | 'reserved' | 'available' | 'like'

  if (action === 'like') {
    // Like doesn't require auth (mirrors ProductController.likeProduct)
    const { data: product } = await supabase
      .from('products')
      .select('like_count')
      .eq('id', id)
      .single()

    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

    const { data, error } = await supabase
      .from('products')
      .update({ like_count: product.like_count + 1 })
      .eq('id', id)
      .select(PRODUCT_SELECT)
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data)
  }

  // Status changes require ownership
  if (!session) return NextResponse.json({ error: 'Not logged in' }, { status: 401 })

  const { data: existing } = await supabase
    .from('products')
    .select('user_id')
    .eq('id', id)
    .single()

  if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  if (existing.user_id !== session.id) {
    return NextResponse.json({ error: 'You can only update your own products' }, { status: 403 })
  }

  const statusMap: Record<string, string> = {
    sold: 'SOLD',
    reserved: 'RESERVED',
    available: 'AVAILABLE',
  }

  const newStatus = statusMap[action]
  if (!newStatus) return NextResponse.json({ error: 'Invalid action' }, { status: 400 })

  const { data, error } = await supabase
    .from('products')
    .update({ status: newStatus })
    .eq('id', id)
    .select(PRODUCT_SELECT)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
