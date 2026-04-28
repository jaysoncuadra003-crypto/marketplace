'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { CartItem } from '@/types'

export default function Navbar() {
  const router   = useRouter()
  const pathname = usePathname()
  const [searchQuery, setSearchQuery]   = useState('')
  const [cartCount,   setCartCount]     = useState(0)
  const [username,    setUsername]      = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Load cart count from localStorage
    const updateCart = () => {
      const cart: CartItem[] = JSON.parse(localStorage.getItem('qcu_cart') || '[]')
      setCartCount(cart.length)
    }
    updateCart()
    window.addEventListener('storage', updateCart)
    window.addEventListener('cartUpdated', updateCart)
    return () => {
      window.removeEventListener('storage', updateCart)
      window.removeEventListener('cartUpdated', updateCart)
    }
  }, [])

  useEffect(() => {
    // Get current user from API
    fetch('/api/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then(data => data && setUsername(data.username))
      .catch(() => null)
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  return (
    <nav className="glass-nav fixed top-0 inset-x-0 z-50 px-6 py-3 flex items-center gap-4">
      {/* Brand */}
      <Link href="/" className="text-lg font-display font-bold text-brand-500 whitespace-nowrap shrink-0">
        QCU Market
      </Link>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex-1 max-w-md relative">
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search products..."
          className="w-full pl-4 pr-12 py-2 rounded-full border-2 border-gray-200 text-sm outline-none focus:border-brand-500 transition-colors"
        />
        <button
          type="submit"
          className="absolute right-1 top-1/2 -translate-y-1/2 bg-brand-500 text-white px-3 py-1.5 rounded-full text-xs font-semibold hover:bg-brand-600 transition-colors"
        >
          🔍
        </button>
      </form>

      {/* Nav links */}
      <div className="flex items-center gap-2 shrink-0">
        <Link
          href="/cart"
          className={`relative px-3 py-2 rounded-full text-sm font-semibold transition-colors ${
            pathname === '/cart' ? 'bg-brand-100 text-brand-600' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          🛒 Cart
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </Link>

        <Link
          href="/post-product"
          className="btn-primary text-sm"
        >
          + Sell
        </Link>

        {username ? (
          <>
            <Link
              href="/profile"
              className={`px-3 py-2 rounded-full text-sm font-semibold transition-colors ${
                pathname === '/profile' ? 'bg-brand-100 text-brand-600' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              👤 {username}
            </Link>
            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-full text-sm text-gray-500 hover:bg-gray-100 transition-colors"
            >
              Logout
            </button>
          </>
        ) : (
          <Link href="/login" className="btn-outline text-sm">
            Login
          </Link>
        )}
      </div>
    </nav>
  )
}
