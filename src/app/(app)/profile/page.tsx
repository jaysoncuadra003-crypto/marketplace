'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { User, Product } from '@/types'

function getMainImage(p: Product): string | null {
  if (p.images) { try { const a = JSON.parse(p.images); if (a[0]) return a[0] } catch {} }
  return p.image_url
}

export default function MyProfilePage() {
  const router = useRouter()
  const [user,     setUser]     = useState<User | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) { router.push('/login'); return }
        setUser(data)
        // Load user's products
        fetch('/api/products?mine=true')
          .then(r => r.json())
          .then(d => setProducts(Array.isArray(d) ? d : []))
          .finally(() => setLoading(false))
      })
      .catch(() => { router.push('/login') })
  }, [router])

  if (loading || !user) return (
    <div className="min-h-screen flex items-center justify-center text-white">Loading…</div>
  )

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
              <span className={`inline-block mt-2 text-xs font-semibold px-3 py-1 rounded-full ${
                user.role === 'SELLER' ? 'bg-purple-100 text-purple-700' : 'bg-brand-100 text-brand-600'
              }`}>{user.role}</span>
            </div>
            <Link href="/profile/edit" className="btn-outline text-sm shrink-0">✏️ Edit Profile</Link>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 mt-6 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <span>✉️</span><span>{user.email}</span>
            </div>
            {user.phone_number && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>📞</span><span>{user.phone_number}</span>
              </div>
            )}
            {user.facebook_profile && (
              <div className="flex items-center gap-2 text-sm">
                <span>💬</span>
                <a href={user.facebook_profile.startsWith('http') ? user.facebook_profile : `https://${user.facebook_profile}`}
                  target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                  Facebook Messenger
                </a>
              </div>
            )}
            {user.gcash_number && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>💳</span><span>GCash: {user.gcash_number}</span>
              </div>
            )}
          </div>

          <div className="flex gap-3 mt-6">
            <Link href="/my-products" className="btn-primary text-sm">📦 My Listings ({products.length})</Link>
            <Link href="/post-product" className="btn-outline text-sm">+ Post Product</Link>
          </div>
        </div>

        {/* Recent products */}
        {products.length > 0 && (
          <div>
            <h2 className="font-display text-xl text-white mb-4">My Products</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.slice(0, 6).map(p => {
                const img = getMainImage(p)
                return (
                  <Link key={p.id} href={`/product/${p.id}`} className="glass-card overflow-hidden hover:shadow-card-hover transition-shadow">
                    <div className="relative h-36 bg-gray-100">
                      {img ? (
                        <Image src={img} alt={p.name} fill className="object-cover" sizes="300px" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl">📦</div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="font-semibold text-gray-800 text-sm truncate">{p.name}</p>
                      <p className="text-brand-600 font-bold text-sm">₱{p.price.toLocaleString()}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
            {products.length > 6 && (
              <div className="text-center mt-4">
                <Link href="/my-products" className="text-white/70 hover:text-white text-sm">
                  View all {products.length} listings →
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
