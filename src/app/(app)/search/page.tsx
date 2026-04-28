'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Product } from '@/types'

const CATEGORIES = [
  'All', 'Books & Modules', 'Electronics', 'Clothing & Uniforms',
  'School Supplies', 'Food & Drinks', 'Services', 'Sports & Fitness',
  'Accessories', 'Others',
]

function getMainImage(p: Product): string | null {
  if (p.images) { try { const a = JSON.parse(p.images); if (a[0]) return a[0] } catch {} }
  return p.image_url
}

function SearchContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const initialQ  = searchParams.get('q') || ''
  const initialCat = searchParams.get('cat') || 'All'

  const [query,    setQuery]    = useState(initialQ)
  const [category, setCategory] = useState(initialCat)
  const [products, setProducts] = useState<Product[]>([])
  const [loading,  setLoading]  = useState(false)

  const doSearch = async (q: string, cat: string) => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q)              params.set('search', q)
    if (cat && cat !== 'All') params.set('category', cat)
    else                params.set('status', 'available')
    const res = await fetch(`/api/products?${params}`);

    // Check if the server actually sent a successful response
    if (!res.ok) {
      const errorText = await res.text(); // Get the error message as text
      console.error("API Error:", res.status, errorText);
      setLoading(false);
      return;
    }

    const data = await res.json();
    setProducts(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  useEffect(() => { doSearch(initialQ, initialCat) }, [initialQ, initialCat])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    router.push(`/search?q=${encodeURIComponent(query)}&cat=${encodeURIComponent(category)}`)
    doSearch(query, category)
  }

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="font-display text-3xl text-white mb-6">Search Products</h1>

        {/* Search bar */}
        <form onSubmit={handleSearch} className="glass-card p-4 flex gap-3 mb-4">
          <input
            type="text" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search by name or description…"
            className="input-field flex-1"
          />
          <button type="submit" className="btn-primary px-6 shrink-0">Search</button>
        </form>

        {/* Category filter */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
          {CATEGORIES.map(cat => (
            <button key={cat}
              onClick={() => { setCategory(cat); doSearch(query, cat) }}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                category === cat
                  ? 'bg-white text-brand-600 shadow-card'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}>
              {cat}
            </button>
          ))}
        </div>

        {/* Results */}
        {loading && <div className="glass-card p-12 text-center text-gray-400">Searching…</div>}

        {!loading && products.length === 0 && (
          <div className="glass-card p-16 text-center">
            <p className="text-5xl mb-4">🔍</p>
            <p className="text-gray-500 font-semibold">No products found</p>
            <p className="text-gray-400 text-sm mt-1">Try a different keyword or category</p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map(p => {
            const img = getMainImage(p)
            return (
              <Link key={p.id} href={`/product/${p.id}`}
                className="glass-card overflow-hidden hover:shadow-card-hover transition-shadow group">
                <div className="relative h-44 bg-gray-100 overflow-hidden">
                  {img ? (
                    <Image src={img} alt={p.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" sizes="380px" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl">📦</div>
                  )}
                  <div className="absolute top-2 left-2">
                    <span className={p.status === 'AVAILABLE' ? 'badge-available' : p.status === 'RESERVED' ? 'badge-reserved' : 'badge-sold'}>
                      {p.status}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-800 truncate">{p.name}</h3>
                  <p className="text-brand-600 font-bold">₱{p.price.toLocaleString()}</p>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-gray-400 text-xs">{p.category || 'Uncategorized'}</p>
                    <p className="text-gray-400 text-xs">♥ {p.like_count}</p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default function SearchPage() {
  return <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white">Loading…</div>}>
    <SearchContent />
  </Suspense>
}
