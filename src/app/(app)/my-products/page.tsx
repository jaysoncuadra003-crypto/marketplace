'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Product } from '@/types'

function getMainImage(p: Product): string | null {
  if (p.images) { try { const a = JSON.parse(p.images); if (a[0]) return a[0] } catch {} }
  return p.image_url
}

export default function MyProductsPage() {
  const router = useRouter()
  const [products, setProducts] = useState<Product[]>([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    fetch('/api/auth/me').then(r => { if (!r.ok) router.push('/login') })
    fetch('/api/products?mine=true')
      .then(r => r.json())
      .then(data => { setProducts(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [router])

  const updateStatus = async (id: number, action: string) => {
    const res = await fetch(`/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    })
    if (res.ok) {
      const updated: Product = await res.json()
      setProducts(prev => prev.map(p => p.id === id ? updated : p))
    }
  }

  const deleteProduct = async (id: number) => {
    if (!confirm('Delete this product?')) return
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' })
    if (res.ok) setProducts(prev => prev.filter(p => p.id !== id))
  }

  const statusColor = { AVAILABLE: 'badge-available', RESERVED: 'badge-reserved', SOLD: 'badge-sold' }

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-3xl text-white">My Products</h1>
            <p className="text-white/70 text-sm mt-1">{products.length} listing{products.length !== 1 ? 's' : ''}</p>
          </div>
          <Link href="/post-product" className="btn-primary text-sm">+ Add Product</Link>
        </div>

        {loading && (
          <div className="glass-card p-12 text-center text-gray-400">Loading your products…</div>
        )}

        {!loading && products.length === 0 && (
          <div className="glass-card p-16 text-center">
            <p className="text-5xl mb-4">📦</p>
            <p className="text-gray-500 font-semibold mb-4">You haven&apos;t listed anything yet</p>
            <Link href="/post-product" className="btn-primary text-sm">Post your first product</Link>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map(p => {
            const img = getMainImage(p)
            return (
              <div key={p.id} className="glass-card overflow-hidden animate-fade-in">
                {/* Image */}
                <div className="relative h-44 bg-gray-100">
                  {img ? (
                    <Image src={img} alt={p.name} fill className="object-cover" sizes="380px" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl">📦</div>
                  )}
                  <div className="absolute top-2 left-2">
                    <span className={statusColor[p.status]}>{p.status}</span>
                  </div>
                </div>

                {/* Info */}
                <div className="p-4">
                  <h3 className="font-semibold text-gray-800 truncate">{p.name}</h3>
                  <p className="text-brand-600 font-bold">₱{p.price.toLocaleString()}</p>
                  <p className="text-gray-400 text-xs mt-0.5">♥ {p.like_count} likes · {p.category || 'Uncategorized'}</p>

                  {/* Actions */}
                  <div className="flex gap-2 mt-3 flex-wrap">
                    <Link href={`/product/${p.id}`}
                      className="text-xs px-3 py-1.5 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
                      View
                    </Link>
                    {p.status === 'AVAILABLE' && (
                      <>
                        <button onClick={() => updateStatus(p.id, 'reserved')}
                          className="text-xs px-3 py-1.5 rounded-full bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-colors">
                          Reserve
                        </button>
                        <button onClick={() => updateStatus(p.id, 'sold')}
                          className="text-xs px-3 py-1.5 rounded-full bg-green-100 text-green-700 hover:bg-green-200 transition-colors">
                          Mark Sold
                        </button>
                      </>
                    )}
                    {p.status !== 'AVAILABLE' && (
                      <button onClick={() => updateStatus(p.id, 'available')}
                        className="text-xs px-3 py-1.5 rounded-full bg-brand-100 text-brand-600 hover:bg-brand-200 transition-colors">
                        Re-list
                      </button>
                    )}
                    <button onClick={() => deleteProduct(p.id)}
                      className="text-xs px-3 py-1.5 rounded-full bg-red-50 text-red-500 hover:bg-red-100 transition-colors ml-auto">
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
