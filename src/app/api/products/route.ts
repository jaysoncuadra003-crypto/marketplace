import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth'

const PRODUCT_SELECT = `
  id, name, description, price, image_url, images,
  user_id, seller_name, seller_contact, gcash_number,
  status, category, like_count, created_at, updated_at,
  user:users!products_user_id_fkey(id, username, full_name, facebook_profile, gcash_number, phone_number)
`

// GET /api/products — all products (mirrors ProductController.getAllProducts)
// GET /api/products?status=available — available only
// GET /api/products?search=keyword — search
// GET /api/products?category=books — by category
// GET /api/products?trending=true — top 10 by likes
// GET /api/products?mine=true — current user's products
export async function GET(request: NextRequest) {
  const supabase = createAdminClient()
  const { searchParams } = new URL(request.url)

  const status    = searchParams.get('status')
  const search    = searchParams.get('search')
  const category  = searchParams.get('category')
  const trending  = searchParams.get('trending')
  const mine      = searchParams.get('mine')

  let query = supabase.from('products').select(PRODUCT_SELECT)

  if (mine === 'true') {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Not logged in' }, { status: 401 })
    query = query.eq('user_id', session.id)
  } else if (status === 'available') {
    query = query.eq('status', 'AVAILABLE')
  }

  if (category) {
    query = query.ilike('category', category)
  }

  if (search) {
    query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
  }

  if (trending === 'true') {
    query = query.eq('status', 'AVAILABLE').order('like_count', { ascending: false }).limit(10)
  } else {
    query = query.order('created_at', { ascending: false })
  }

  const { data, error } = await query

  if (error) {
    console.error('Products GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 })
  }

  return NextResponse.json(data)
}

// POST /api/products — create product (mirrors ProductController.createProduct)
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not logged in' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { name, description, price, image_url, images, category, status } = body

    if (!name || price === undefined) {
      return NextResponse.json({ error: 'Name and price are required' }, { status: 400 })
    }

    const supabase = createAdminClient()

    // Get user details to set seller info (mirrors ProductService.createProduct)
    const { data: user } = await supabase
      .from('users')
      .select('full_name, username, phone_number, gcash_number')
      .eq('id', session.id)
      .single()

    // Extract first image from images JSON array as image_url
    let finalImageUrl = image_url || null
    if (!finalImageUrl && images) {
      try {
        const arr = JSON.parse(images)
        if (Array.isArray(arr) && arr.length > 0) finalImageUrl = arr[0]
      } catch { /* ignore */ }
    }

    const { data: product, error } = await supabase
      .from('products')
      .insert({
        name,
        description: description || null,
        price: Number(price),
        image_url: finalImageUrl,
        images: images || null,
        user_id: session.id,
        seller_name: user?.full_name || user?.username || session.username,
        seller_contact: user?.phone_number || null,
        gcash_number: user?.gcash_number || null,
        status: status || 'AVAILABLE',
        category: category || null,
        like_count: 0,
      })
      .select(PRODUCT_SELECT)
      .single()

    if (error || !product) {
      console.error('Product create error:', error)
      return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
    }

    return NextResponse.json(product, { status: 201 })
  } catch (err) {
    console.error('Product POST exception:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
