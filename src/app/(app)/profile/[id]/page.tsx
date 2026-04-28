'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { User, Product, Feedback, SellerStats } from '@/types'

function getMainImage(p: Product): string | null {
  if (p.images) { try { const a = JSON.parse(p.images); if (a[0]) return a[0] } catch {} }
  return p.image_url
}

export default function PublicProfilePage() {
  const { id } = useParams<{ id: string }>()

  const [user,      setUser]      = useState<User | null>(null)
  const [products,  setProducts]  = useState<Product[]>([])
  const [reviews,   setReviews]   = useState<Feedback[]>([])
  const [stats,     setStats]     = useState<SellerStats | null>(null)
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [loading,   setLoading]   = useState(true)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })
  const [reviewError, setReviewError] = useState('')
  const [submitting,  setSubmitting]  = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(d => d && setCurrentId(d.id))
    fetch(`/api/users/${id}`).then(r => r.ok ? r.json() : null).then(setUser)
    fetch(`/api/products?status=available`).then(r => r.json()).then((all: Product[]) => {
      setProducts(all.filter(p => (p.user?.id || p.user_id) === Number(id)).slice(0, 6))
    })
    fetch(`/api/feedback?sellerId=${id}`).then(r => r.json()).then(setReviews)
    fetch(`/api/feedback?sellerId=${id}&stats=true`).then(r => r.json()).then(setStats)
      .finally(() => setLoading(false))
  }, [id])

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    setReviewError(''); setSubmitting(true)
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...reviewForm, sellerId: id }),
    })
    const data = await res.json()
    setSubmitting(false)
    if (!res.ok) { setReviewError(data.error); return }
    setReviews(prev => [data, ...prev])
    setShowReviewForm(false)
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center text-white">Loading…</div>
  if (!user)   return <div className="min-h-screen flex items-center justify-center text-white">User not found</div>

  const isOwn  = currentId === user.id
  const initial = (user.full_name || user.username).charAt(0).toUpperCase()

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile card */}
        <div className="glass-card p-8 animate-slide-up">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold text-white shrink-0"
              style={{ background: 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)' }}>
              {initial}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h1 className="font-display text-2xl text-gray-800">{user.full_name || user.username}</h1>
              <p className="text-gray-400 text-sm">@{user.username}</p>
              <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start">
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${user.role === 'SELLER' ? 'bg-purple-100 text-purple-700' : 'bg-brand-100 text-brand-600'}`}>
                  {user.role}
                </span>
                {stats && stats.totalReviews > 0 && (
                  <span className="text-xs text-gray-500">
                    ⭐ {stats.averageRating} ({stats.totalReviews} reviews)
                  </span>
                )}
              </div>
            </div>
            {isOwn ? (
              <Link href="/profile/edit" className="btn-outline text-sm shrink-0">✏️ Edit Profile</Link>
            ) : currentId && (
              <button onClick={() => setShowReviewForm(true)} className="btn-primary text-sm shrink-0">
                ⭐ Leave Review
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3 mt-6 pt-6 border-t border-gray-100">
            {user.phone_number && (
              <div className="flex items-center gap-2 text-sm text-gray-600"><span>📞</span><span>{user.phone_number}</span></div>
            )}
            {user.facebook_profile && (
              <div className="flex items-center gap-2 text-sm">
                <span>💬</span>
                <a href={user.facebook_profile.startsWith('http') ? user.facebook_profile : `https://${user.facebook_profile}`}
                  target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                  Message on Facebook
                </a>
              </div>
            )}
            {user.gcash_number && (
              <div className="flex items-center gap-2 text-sm text-gray-600"><span>💳</span><span>GCash: {user.gcash_number}</span></div>
            )}
          </div>
        </div>

        {/* Review form */}
        {showReviewForm && (
          <div className="glass-card p-6">
            <h2 className="font-display text-xl text-gray-800 mb-4">Leave a Review</h2>
            {reviewError && <p className="text-red-500 text-sm mb-3">{reviewError}</p>}
            <form onSubmit={submitReview} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Rating</label>
                <div className="flex gap-2">
                  {[1,2,3,4,5].map(n => (
                    <button key={n} type="button"
                      onClick={() => setReviewForm(f => ({ ...f, rating: n }))}
                      className={`text-2xl transition-transform hover:scale-110 ${n <= reviewForm.rating ? 'text-yellow-400' : 'text-gray-300'}`}>
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Comment (optional)</label>
                <textarea rows={3} className="input-field resize-none" placeholder="Share your experience…"
                  value={reviewForm.comment} onChange={e => setReviewForm(f => ({ ...f, comment: e.target.value }))} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowReviewForm(false)} className="btn-outline flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1 disabled:opacity-60">
                  {submitting ? 'Submitting…' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Products */}
        {products.length > 0 && (
          <div>
            <h2 className="font-display text-xl text-white mb-4">{user.full_name || user.username}&apos;s Listings</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map(p => {
                const img = getMainImage(p)
                return (
                  <Link key={p.id} href={`/product/${p.id}`} className="glass-card overflow-hidden hover:shadow-card-hover transition-shadow">
                    <div className="relative h-36 bg-gray-100">
                      {img ? <Image src={img} alt={p.name} fill className="object-cover" sizes="300px" /> :
                        <div className="w-full h-full flex items-center justify-center text-3xl">📦</div>}
                    </div>
                    <div className="p-3">
                      <p className="font-semibold text-gray-800 text-sm truncate">{p.name}</p>
                      <p className="text-brand-600 font-bold text-sm">₱{p.price.toLocaleString()}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {/* Reviews */}
        {reviews.length > 0 && (
          <div className="glass-card p-6">
            <h2 className="font-display text-xl text-gray-800 mb-4">Reviews</h2>
            <div className="space-y-4">
              {reviews.map(r => (
                <div key={r.id} className="border-b border-gray-100 pb-4 last:border-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-sm text-gray-700">
                      {r.reviewer?.full_name || r.reviewer?.username}
                    </span>
                    <span className="text-yellow-400 text-sm">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</span>
                  </div>
                  {r.comment && <p className="text-gray-600 text-sm">{r.comment}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
