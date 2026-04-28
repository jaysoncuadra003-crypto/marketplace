'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { CartItem } from '@/types'

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([])

  useEffect(() => {
    const load = () => setCart(JSON.parse(localStorage.getItem('qcu_cart') || '[]'))
    load()
    window.addEventListener('cartUpdated', load)
    return () => window.removeEventListener('cartUpdated', load)
  }, [])

  const removeItem = (id: number) => {
    const updated = cart.filter(i => i.id !== id)
    localStorage.setItem('qcu_cart', JSON.stringify(updated))
    setCart(updated)
    window.dispatchEvent(new Event('cartUpdated'))
  }

  const clearCart = () => {
    localStorage.setItem('qcu_cart', '[]')
    setCart([])
    window.dispatchEvent(new Event('cartUpdated'))
  }

  const total = cart.reduce((s, i) => s + i.price, 0)

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-3xl text-white">My Cart</h1>
          {cart.length > 0 && (
            <button onClick={clearCart} className="text-white/60 hover:text-white text-sm transition-colors">
              Clear all
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="glass-card p-16 text-center">
            <p className="text-5xl mb-4">🛒</p>
            <p className="text-gray-500 font-semibold mb-4">Your cart is empty</p>
            <Link href="/" className="btn-primary text-sm">Browse Products</Link>
          </div>
        ) : (
          <>
            <div className="space-y-3 mb-6">
              {cart.map(item => (
                <div key={item.id} className="glass-card flex items-center gap-4 p-4">
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-gray-100">
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="64px" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/product/${item.id}`} className="font-semibold text-gray-800 hover:text-brand-600 transition-colors truncate block">
                      {item.name}
                    </Link>
                    {item.sellerName && <p className="text-gray-400 text-xs">by {item.sellerName}</p>}
                    <p className="text-brand-600 font-bold mt-1">₱{item.price.toLocaleString()}</p>
                  </div>
                  <button onClick={() => removeItem(item.id)}
                    className="text-red-400 hover:text-red-600 transition-colors text-xl shrink-0">
                    ×
                  </button>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600 font-semibold">
                  {cart.length} item{cart.length !== 1 ? 's' : ''}
                </span>
                <span className="text-2xl font-bold text-brand-600">₱{total.toLocaleString()}</span>
              </div>
              <p className="text-gray-400 text-xs mb-4">
                💡 Contact each seller directly via Facebook Messenger or GCash to complete your purchase.
              </p>
              <div className="space-y-2">
                {cart.map(item => (
                  <Link key={item.id} href={`/product/${item.id}`}
                    className="flex items-center justify-between text-sm text-brand-500 hover:underline">
                    <span>Contact seller for: {item.name}</span>
                    <span>→</span>
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
