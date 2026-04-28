'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Product, CartItem } from '@/types'

function parseImages(product: Product): string[] {
  if (product.images) {
    try {
      const arr = JSON.parse(product.images)
      if (Array.isArray(arr) && arr.length > 0) return arr
    } catch { /* ignore */ }
  }
  if (product.image_url) return [product.image_url]
  return []
}

function StatusBadge({ status }: { status: Product['status'] }) {
  const classes = {
    AVAILABLE: 'badge-available',
    RESERVED:  'badge-reserved',
    SOLD:      'badge-sold',
  }
  return <span className={classes[status]}>{status}</span>
}

export default function HomePage() {
  const [products,     setProducts]     = useState<Product[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading,      setLoading]      = useState(true)
  const [swipeClass,   setSwipeClass]   = useState('')
  const [cartCount,    setCartCount]    = useState(0)
  const [indicator,    setIndicator]    = useState<'like' | 'skip' | null>(null)

  // Drag state
  const isDragging = useRef(false)
  const startX     = useRef(0)
  const currentX   = useRef(0)
  const cardRef    = useRef<HTMLDivElement>(null)

  // Load products on mount
  useEffect(() => {
    fetch('/api/products?status=available')
      .then(r => r.json())
      .then((data: Product[]) => {
        setProducts(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  // Cart count
  useEffect(() => {
    const update = () => {
      const cart: CartItem[] = JSON.parse(localStorage.getItem('qcu_cart') || '[]')
      setCartCount(cart.length)
    }
    update()
    window.addEventListener('cartUpdated', update)
    return () => window.removeEventListener('cartUpdated', update)
  }, [])

  const product = products[currentIndex]

  const nextProduct = useCallback(() => {
    setCurrentIndex(i => i + 1)
    setSwipeClass('')
    setIndicator(null)
    if (cardRef.current) {
      cardRef.current.style.transform = ''
    }
  }, [])

  const likeProductApi = useCallback(async (id: number) => {
    await fetch(`/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'like' }),
    }).catch(() => null)
  }, [])

  const skipProduct = () => {
    setSwipeClass('animate-swipe-left')
    setTimeout(nextProduct, 300)
  }

  const likeProduct = () => {
    if (!product) return
    setSwipeClass('animate-swipe-right')
    likeProductApi(product.id)
    setTimeout(nextProduct, 300)
  }

  const addToCart = () => {
    if (!product) return
    const images = parseImages(product)
    const cart: CartItem[] = JSON.parse(localStorage.getItem('qcu_cart') || '[]')
    if (!cart.find(i => i.id === product.id)) {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        imageUrl: images[0] || null,
        sellerName: product.seller_name,
      })
      localStorage.setItem('qcu_cart', JSON.stringify(cart))
      window.dispatchEvent(new Event('cartUpdated'))
    }
  }

  // Touch/mouse drag handlers
  const startDrag = (e: React.MouseEvent | React.TouchEvent) => {
    const target = e.target as HTMLElement
    if (target.tagName === 'A' || target.closest('a') || target.tagName === 'BUTTON') return
    isDragging.current = true
    startX.current = 'touches' in e ? e.touches[0].clientX : e.clientX
    cardRef.current?.classList.add('transition-none')
  }

  const onDrag = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging.current || !cardRef.current) return
    e.preventDefault()
    currentX.current = 'touches' in e ? (e as TouchEvent).touches[0].clientX : (e as MouseEvent).clientX
    const diff = currentX.current - startX.current
    const rotation = diff * 0.08
    cardRef.current.style.transform = `translateX(${diff}px) rotate(${rotation}deg)`
    if (diff < -50)      setIndicator('skip')
    else if (diff > 50)  setIndicator('like')
    else                 setIndicator(null)
  }, [])

  const endDrag = useCallback(() => {
    if (!isDragging.current) return
    isDragging.current = false
    cardRef.current?.classList.remove('transition-none')
    const diff = currentX.current - startX.current
    if (diff < -100)     skipProduct()
    else if (diff > 100) likeProduct()
    else {
      if (cardRef.current) cardRef.current.style.transform = ''
      setIndicator(null)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product])

  useEffect(() => {
    document.addEventListener('mousemove', onDrag)
    document.addEventListener('touchmove', onDrag, { passive: false })
    document.addEventListener('mouseup', endDrag)
    document.addEventListener('touchend', endDrag)
    return () => {
      document.removeEventListener('mousemove', onDrag)
      document.removeEventListener('touchmove', onDrag)
      document.removeEventListener('mouseup', endDrag)
      document.removeEventListener('touchend', endDrag)
    }
  }, [onDrag, endDrag])

  const images = product ? parseImages(product) : []

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-6"
      style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>

      {/* Header */}
      <header className="text-center text-white mb-6 animate-fade-in">
        <h1 className="font-display text-4xl mb-2 drop-shadow-lg">QCU Marketplace</h1>
        <p className="text-white/80 text-lg">Swipe to discover campus deals</p>
      </header>

      {/* Mini nav */}
      <nav className="flex gap-3 mb-6 animate-fade-in">
        <Link href="/search"       className="glass-nav px-4 py-2 rounded-full text-sm font-semibold text-gray-700 hover:bg-white/90 transition-colors">🔍 Search</Link>
        <Link href="/cart"         className="glass-nav px-4 py-2 rounded-full text-sm font-semibold text-gray-700 hover:bg-white/90 transition-colors relative">
          🛒 Cart {cartCount > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center">{cartCount}</span>}
        </Link>
        <Link href="/post-product" className="btn-primary text-sm">+ Sell</Link>
        <Link href="/login"        className="glass-nav px-4 py-2 rounded-full text-sm font-semibold text-gray-700 hover:bg-white/90 transition-colors">👤 Login</Link>
      </nav>

      {/* Card area */}
      <div className="w-full max-w-sm">
        {loading && (
          <div className="glass-card p-16 text-center text-gray-500 animate-pulse">
            Loading products...
          </div>
        )}

        {!loading && products.length === 0 && (
          <div className="glass-card p-16 text-center">
            <p className="text-5xl mb-4">📦</p>
            <p className="text-gray-500 font-semibold">No products yet!</p>
            <Link href="/post-product" className="btn-primary inline-block mt-4 text-sm">Be the first to sell</Link>
          </div>
        )}

        {!loading && currentIndex >= products.length && products.length > 0 && (
          <div className="glass-card p-16 text-center animate-bounce-in">
            <p className="text-5xl mb-4">🎉</p>
            <p className="text-gray-700 font-semibold text-lg mb-2">You&apos;ve seen everything!</p>
            <p className="text-gray-400 text-sm mb-6">Check back later for new listings.</p>
            <button
              onClick={() => setCurrentIndex(0)}
              className="btn-primary text-sm"
            >
              Start over
            </button>
          </div>
        )}

        {!loading && product && currentIndex < products.length && (
          <div className="relative" style={{ height: 580 }}>
            {/* Card */}
            <div
              ref={cardRef}
              className={`glass-card absolute inset-0 cursor-grab active:cursor-grabbing select-none overflow-hidden animate-card-enter ${swipeClass}`}
              onMouseDown={startDrag}
              onTouchStart={startDrag}
            >
              {/* Indicators */}
              <div className={`absolute top-6 left-6 z-10 text-4xl font-black text-red-400 transition-opacity duration-150 ${indicator === 'skip' ? 'opacity-100' : 'opacity-0'}`}>✕</div>
              <div className={`absolute top-6 right-6 z-10 text-4xl font-black text-green-400 transition-opacity duration-150 ${indicator === 'like' ? 'opacity-100' : 'opacity-0'}`}>♥</div>

              {/* Image */}
              <div className="relative h-64 bg-gray-100 overflow-hidden">
                {images.length > 0 ? (
                  <Image
                    src={images[0]}
                    alt={product.name}
                    fill
                    className="object-cover pointer-events-none"
                    sizes="384px"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-6xl">📦</div>
                )}
                {images.length > 1 && (
                  <div className="absolute bottom-3 right-3 bg-black/70 text-white text-xs px-3 py-1 rounded-full font-semibold">
                    📸 +{images.length - 1} more
                  </div>
                )}
                <div className="absolute top-3 left-3">
                  <StatusBadge status={product.status} />
                </div>
              </div>

              {/* Info */}
              <div className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <h2 className="font-display text-xl text-gray-800 leading-tight">{product.name}</h2>
                  <span className="text-brand-600 font-bold text-lg ml-2 shrink-0">
                    ₱{product.price.toLocaleString()}
                  </span>
                </div>
                <p className="text-gray-500 text-sm mb-3 line-clamp-2">{product.description || 'No description'}</p>
                <div className="flex items-center justify-between">
                  <div>
                    {product.user ? (
                      <Link
                        href={`/profile/${product.user.id}`}
                        className="text-brand-500 text-sm font-semibold hover:underline"
                        onClick={e => e.stopPropagation()}
                      >
                        👤 {product.user.full_name || product.user.username}
                      </Link>
                    ) : (
                      <span className="text-gray-400 text-sm">👤 {product.seller_name || 'Unknown'}</span>
                    )}
                    {product.category && (
                      <p className="text-gray-400 text-xs mt-0.5">📁 {product.category}</p>
                    )}
                  </div>
                  <Link
                    href={`/product/${product.id}`}
                    className="btn-outline text-xs px-3 py-1.5"
                    onClick={e => e.stopPropagation()}
                  >
                    👁️ Details
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        {!loading && product && currentIndex < products.length && (
          <div className="flex justify-center gap-4 mt-4 animate-fade-in">
            <button
              onClick={skipProduct}
              className="w-14 h-14 rounded-full bg-white shadow-card text-2xl hover:scale-110 transition-transform active:scale-95"
              title="Skip"
            >✕</button>
            <button
              onClick={addToCart}
              className="w-14 h-14 rounded-full bg-white shadow-card text-2xl hover:scale-110 transition-transform active:scale-95"
              title="Add to cart"
            >🛒</button>
            <button
              onClick={likeProduct}
              className="w-14 h-14 rounded-full bg-white shadow-card text-2xl hover:scale-110 transition-transform active:scale-95"
              title="Like"
            >♥</button>
          </div>
        )}

        {/* Progress */}
        {products.length > 0 && (
          <p className="text-center text-white/60 text-sm mt-4">
            {Math.min(currentIndex + 1, products.length)} / {products.length}
          </p>
        )}
      </div>
    </div>
  )
}
