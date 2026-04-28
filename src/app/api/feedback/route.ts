import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth'

const FEEDBACK_SELECT = `
  id, rating, comment, reviewer_id, seller_id, product_id, created_at, updated_at,
  reviewer:users!feedback_reviewer_id_fkey(id, username, full_name),
  seller:users!feedback_seller_id_fkey(id, username, full_name),
  product:products!feedback_product_id_fkey(id, name)
`

// GET /api/feedback?sellerId=123 — get seller's reviews
// GET /api/feedback?sellerId=123&stats=true — get stats
// GET /api/feedback?sellerId=123&check=true — check if current user reviewed
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const sellerId = searchParams.get('sellerId')
  const stats    = searchParams.get('stats')
  const check    = searchParams.get('check')

  if (!sellerId) {
    return NextResponse.json({ error: 'sellerId is required' }, { status: 400 })
  }

  const supabase = createAdminClient()

  if (stats === 'true') {
    // Mirrors FeedbackService.getSellerRatingStats
    const { data: feedbacks } = await supabase
      .from('feedback')
      .select('rating')
      .eq('seller_id', sellerId)

    if (!feedbacks || feedbacks.length === 0) {
      return NextResponse.json({ averageRating: 0, totalReviews: 0, ratings: [0,0,0,0,0] })
    }

    const ratingCounts = [0, 0, 0, 0, 0]
    let sum = 0
    for (const f of feedbacks) {
      ratingCounts[f.rating - 1]++
      sum += f.rating
    }
    const avg = Math.round((sum / feedbacks.length) * 10) / 10

    return NextResponse.json({ averageRating: avg, totalReviews: feedbacks.length, ratings: ratingCounts })
  }

  if (check === 'true') {
    // Mirrors FeedbackController.checkIfReviewed
    const session = await getSession()
    if (!session) return NextResponse.json({ error: 'Not logged in' }, { status: 401 })

    const { data } = await supabase
      .from('feedback')
      .select(FEEDBACK_SELECT)
      .eq('reviewer_id', session.id)
      .eq('seller_id', sellerId)
      .maybeSingle()

    return NextResponse.json(data)
  }

  // Get all reviews for seller
  const { data, error } = await supabase
    .from('feedback')
    .select(FEEDBACK_SELECT)
    .eq('seller_id', sellerId)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST /api/feedback — create review (mirrors FeedbackController.createFeedback)
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not logged in' }, { status: 401 })

  const body = await request.json()
  const { rating, comment, sellerId, productId } = body

  if (!rating || !sellerId) {
    return NextResponse.json({ error: 'Rating and sellerId are required' }, { status: 400 })
  }

  if (rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })
  }

  if (session.id === Number(sellerId)) {
    return NextResponse.json({ error: 'You cannot review yourself' }, { status: 400 })
  }

  const supabase = createAdminClient()

  // Check already reviewed
  const { data: existing } = await supabase
    .from('feedback')
    .select('id')
    .eq('reviewer_id', session.id)
    .eq('seller_id', sellerId)
    .maybeSingle()

  if (existing) {
    return NextResponse.json({ error: 'You have already reviewed this seller' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('feedback')
    .insert({
      rating,
      comment: comment || null,
      reviewer_id: session.id,
      seller_id: Number(sellerId),
      product_id: productId ? Number(productId) : null,
    })
    .select(FEEDBACK_SELECT)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}

// PUT /api/feedback?id=123 — update review
export async function PUT(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not logged in' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

  const body = await request.json()
  const { rating, comment } = body

  if (rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })
  }

  const supabase = createAdminClient()

  const { data: existing } = await supabase
    .from('feedback')
    .select('reviewer_id')
    .eq('id', id)
    .single()

  if (!existing) return NextResponse.json({ error: 'Feedback not found' }, { status: 404 })
  if (existing.reviewer_id !== session.id) {
    return NextResponse.json({ error: 'You can only update your own reviews' }, { status: 403 })
  }

  const { data, error } = await supabase
    .from('feedback')
    .update({ rating, comment })
    .eq('id', id)
    .select(FEEDBACK_SELECT)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// DELETE /api/feedback?id=123 — delete review
export async function DELETE(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not logged in' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

  const supabase = createAdminClient()

  const { data: existing } = await supabase
    .from('feedback')
    .select('reviewer_id')
    .eq('id', id)
    .single()

  if (!existing) return NextResponse.json({ error: 'Feedback not found' }, { status: 404 })
  if (existing.reviewer_id !== session.id) {
    return NextResponse.json({ error: 'You can only delete your own reviews' }, { status: 403 })
  }

  await supabase.from('feedback').delete().eq('id', id)
  return NextResponse.json({ message: 'Review deleted successfully' })
}
