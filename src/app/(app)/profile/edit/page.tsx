'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { User } from '@/types'

export default function EditProfilePage() {
  const router = useRouter()
  const [user,    setUser]    = useState<User | null>(null)
  const [form,    setForm]    = useState({ full_name: '', phone_number: '', facebook_profile: '', gcash_number: '' })
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) { router.push('/login'); return }
        setUser(data)
        setForm({
          full_name:        data.full_name        || '',
          phone_number:     data.phone_number     || '',
          facebook_profile: data.facebook_profile || '',
          gcash_number:     data.gcash_number     || '',
        })
      })
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setError(''); setSuccess(''); setLoading(true)

    const res = await fetch(`/api/users/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()
    setLoading(false)

    if (!res.ok) { setError(data.error || 'Update failed'); return }
    setSuccess('Profile updated successfully!')
    setUser(data)
    setTimeout(() => router.push('/profile'), 1500)
  }

  if (!user) return <div className="min-h-screen flex items-center justify-center text-white">Loading…</div>

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="glass-card p-8 animate-slide-up">
          <h1 className="font-display text-2xl text-gray-800 mb-1">Edit Profile</h1>
          <p className="text-gray-400 text-sm mb-6">Update your contact information</p>

          {error   && <div className="bg-red-50  border border-red-200  text-red-600  text-sm px-4 py-3 rounded-xl mb-5">{error}</div>}
          {success && <div className="bg-green-50 border border-green-200 text-green-600 text-sm px-4 py-3 rounded-xl mb-5">{success}</div>}

          {/* Read-only info */}
          <div className="bg-gray-50 rounded-xl p-4 mb-5 space-y-1">
            <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-2">Account Info (cannot change)</p>
            <p className="text-sm text-gray-700"><span className="font-medium">Username:</span> {user.username}</p>
            <p className="text-sm text-gray-700"><span className="font-medium">Email:</span> {user.email}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
              <input className="input-field" placeholder="Your full name" value={form.full_name}
                onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Phone Number</label>
              <input type="tel" className="input-field" placeholder="09XX XXX XXXX" value={form.phone_number}
                onChange={e => setForm(f => ({ ...f, phone_number: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Facebook Messenger Link</label>
              <input className="input-field" placeholder="m.me/yourname or full URL" value={form.facebook_profile}
                onChange={e => setForm(f => ({ ...f, facebook_profile: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">GCash Number</label>
              <input className="input-field" placeholder="09XX XXX XXXX" value={form.gcash_number}
                onChange={e => setForm(f => ({ ...f, gcash_number: e.target.value }))} />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => router.push('/profile')}
                className="btn-outline flex-1 py-3">Cancel</button>
              <button type="submit" disabled={loading}
                className="btn-primary flex-1 py-3 disabled:opacity-60">
                {loading ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
