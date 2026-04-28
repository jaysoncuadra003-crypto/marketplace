'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { UserRole } from '@/types'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    username: '', email: '', password: '', full_name: '',
    role: 'BUYER' as UserRole, phone_number: '', facebook_profile: '', gcash_number: '',
  })
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()
    setLoading(false)

    if (!res.ok) {
      setError(data.error || 'Registration failed')
      return
    }

    router.push('/')
    router.refresh()
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }))

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8"
      style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>

      <div className="glass-card w-full max-w-md p-10 animate-slide-up">
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl text-brand-500 mb-2">Join QCU Market</h1>
          <p className="text-gray-400 text-sm">Create your account to start trading</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl mb-5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Username *</label>
              <input type="text" required className="input-field" placeholder="johndoe"
                value={form.username} onChange={set('username')} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
              <input type="text" className="input-field" placeholder="John Doe"
                value={form.full_name} onChange={set('full_name')} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email *</label>
            <input type="email" required className="input-field" placeholder="john@example.com"
              value={form.email} onChange={set('email')} />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password *</label>
            <input type="password" required className="input-field" placeholder="Min. 6 characters"
              minLength={6} value={form.password} onChange={set('password')} />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Role</label>
            <select className="input-field" value={form.role} onChange={set('role')}>
              <option value="BUYER">Buyer</option>
              <option value="SELLER">Seller</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Phone Number</label>
            <input type="tel" className="input-field" placeholder="09XX XXX XXXX"
              value={form.phone_number} onChange={set('phone_number')} />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Facebook Messenger (optional)</label>
            <input type="text" className="input-field" placeholder="m.me/yourname"
              value={form.facebook_profile} onChange={set('facebook_profile')} />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">GCash Number (optional)</label>
            <input type="text" className="input-field" placeholder="09XX XXX XXXX"
              value={form.gcash_number} onChange={set('gcash_number')} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3 text-base disabled:opacity-60 mt-2"
          >
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-brand-500 font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}
