'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Product, Feedback, SellerStats } from '@/types'

function parseImages(p: Product): string[] {
  if (p.images) { try { const a = JSON.parse(p.images); if (Array.isArray(a) && a.length) return a } catch {} }
  if (p.image_url) return [p.image_url]
  return []
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router  = useRouter()

  const [product,   setProduct]   = useState<Product | null>(null)
  const [reviews,   setReviews]   = useState<Feedback[]>([])
  const [stats,     setStats]     = useState<SellerStats | null>(null)
  const [imgIndex,  setImgIndex]  = useState(0)
  const [loading,   setLoading]   = useState(true)
  const [inCart,    setInCart]    = useState(false)
  const [currentId, setCurrentId] = useState<number | null>(null)

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(d => d && setCurrentId(d.id))

    fetch(`/api/products/${id}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) { router.push('/'); return }
        setProduct(data)
        setLoading(false)
        // Check cart
        const cart = JSON.parse(localStorage.getItem('qcu_cart') || '[]')
        setInCart(cart.some((i: { id: number }) => i.id === data.id))
        // Load reviews
        const sid = data.user?.id || data.user_id
        if (sid) {
          fetch(`/api/feedback?sellerId=${sid}`).then(r => r.json()).then(setReviews).catch(() => null)
          fetch(`/api/feedback?sellerId=${sid}&stats=true`).then(r => r.json()).then(setStats).catch(() => null)
        }
      })
      .catch(() => { setLoading(false); router.push('/') })
  }, [id, router])

  const likeProduct = async () => {
    if (!product) return
    await fetch(`/api/products/${product.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'like' }),
    })
    setProduct(p => p ? { ...p, like_count: p.like_count + 1 } : p)
  }

  const toggleCart = () => {
    if (!product) return
    const images = parseImages(product)
    const cart = JSON.parse(localStorage.getItem('qcu_cart') || '[]')
    if (inCart) {
      localStorage.setItem('qcu_cart', JSON.stringify(cart.filter((i: { id: number }) => i.id !== product.id)))
      setInCart(false)
    } else {
      cart.push({ id: product.id, name: product.name, price: product.price, imageUrl: images[0] || null, sellerName: product.seller_name })
      localStorage.setItem('qcu_cart', JSON.stringify(cart))
      setInCart(true)
    }
    window.dispatchEvent(new Event('cartUpdated'))
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center text-white">Loading…</div>
  if (!product) return null

  const images   = parseImages(product)
  const sellerId = product.user?.id || product.user_id
  const isOwner  = currentId === (product.user?.id || product.user_id)

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => router.back()} className="text-white/80 hover:text-white text-sm mb-4 flex items-center gap-1">
          ← Back
        </button>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Images */}
          <div className="glass-card overflow-hidden">
            <div className="relative h-72 bg-gray-100">
              {images.length > 0 ? (
                <Image src={images[imgIndex]} alt={product.name} fill className="object-cover" sizes="500px" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-6xl">📦</div>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 p-3 overflow-x-auto">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setImgIndex(i)}
                    className={`relative w-16 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-colors ${i === imgIndex ? 'border-brand-500' : 'border-transparent'}`}>
                    <Image src={img} alt={`thumb ${i+1}`} fill className="object-cover" sizes="64px" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="glass-card p-6 flex flex-col gap-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h1 className="font-display text-2xl text-gray-800">{product.name}</h1>
                <span className={`shrink-0 ${product.status === 'AVAILABLE' ? 'badge-available' : product.status === 'RESERVED' ? 'badge-reserved' : 'badge-sold'}`}>
                  {product.status}
                </span>
              </div>
              <p className="text-3xl font-bold text-brand-600 mt-1">₱{product.price.toLocaleString()}</p>
              {product.category && <p className="text-gray-400 text-sm mt-1">📁 {product.category}</p>}
            </div>

            {product.description && (
              <p className="text-gray-600 text-sm leading-relaxed">{product.description}</p>
            )}

            {/* Seller info */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-2">
              <p className="font-semibold text-gray-700 text-sm">Seller Info</p>
              {product.user && (
                <Link href={`/profile/${sellerId}`} className="text-brand-500 font-semibold text-sm hover:underline">
                  👤 {product.user.full_name || product.user.username}
                </Link>
              )}
              {(product.user?.facebook_profile || product.seller_contact) && (
                <a href={product.user?.facebook_profile || '#'}
                  target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-blue-600 text-sm hover:underline">
                  💬 Message on Facebook
                </a>
              )}
              {(product.user?.gcash_number || product.gcash_number) && (
                <p className="text-gray-600 text-sm">
                  💳 GCash: {product.user?.gcash_number || product.gcash_number}
                </p>
              )}
              {(product.user?.phone_number || product.seller_contact) && (
                <p className="text-gray-600 text-sm">
                  📞 {product.user?.phone_number || product.seller_contact}
                </p>
              )}
            </div>

            {/* Stats */}
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span>♥ {product.like_count} likes</span>
              {stats && stats.totalReviews > 0 && (
                <span>⭐ {stats.averageRating} ({stats.totalReviews} reviews)</span>
              )}
            </div>

            {/* Actions */}
            {!isOwner && (
              <div className="flex gap-3">
                <button onClick={likeProduct}
                  className="btn-outline flex-1 py-2.5 text-sm">♥ Like</button>
                <button onClick={toggleCart}
                  className={`flex-1 py-2.5 text-sm rounded-full font-semibold transition-all ${inCart ? 'bg-red-100 text-red-600 border-2 border-red-200 hover:bg-red-200' : 'btn-primary'}`}>
                  {inCart ? '🗑 Remove from Cart' : '🛒 Add to Cart'}
                </button>
              </div>
            )}
            {isOwner && (
              <Link href="/my-products" className="btn-outline text-sm text-center py-2.5">
                Manage this listing
              </Link>
            )}
          </div>
        </div>

        {/* Reviews */}
        {reviews.length > 0 && (
          <div className="glass-card p-6 mt-6">
            <h2 className="font-display text-xl text-gray-800 mb-4">Reviews for this Seller</h2>
            <div className="space-y-4">
              {reviews.map(r => (
                <div key={r.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-sm text-gray-700">
                      {r.reviewer?.full_name || r.reviewer?.username || 'Anonymous'}
                    </span>
                    <span className="text-yellow-500">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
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
