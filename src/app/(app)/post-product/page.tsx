'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Image from 'next/image'

const CATEGORIES = [
  'Books & Modules', 'Electronics', 'Clothing & Uniforms', 'School Supplies',
  'Food & Drinks', 'Services', 'Sports & Fitness', 'Accessories', 'Others',
]

interface PreviewImage { file: File; preview: string }

export default function PostProductPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    name: '', price: '', category: '', description: '',
  })
  const [images,  setImages]  = useState<PreviewImage[]>([])
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const dropRef = useRef<HTMLDivElement>(null)

  // Auth guard
  useEffect(() => {
    fetch('/api/auth/me').then(r => {
      if (!r.ok) router.push('/login')
    })
  }, [router])

  const addFiles = (files: File[]) => {
    const remaining = 5 - images.length
    const toAdd = files.filter(f => f.type.startsWith('image/')).slice(0, remaining)
    toAdd.forEach(file => {
      if (file.size > 5 * 1024 * 1024) { setError(`${file.name} exceeds 5MB`); return }
      const reader = new FileReader()
      reader.onload = e => setImages(prev => [...prev, { file, preview: e.target!.result as string }])
      reader.readAsDataURL(file)
    })
  }

  const removeImage = (i: number) => setImages(prev => prev.filter((_, idx) => idx !== i))

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    dropRef.current?.classList.remove('border-brand-500', 'bg-brand-50')
    addFiles(Array.from(e.dataTransfer.files))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (images.length === 0) { setError('Please add at least one image'); return }
    setError(''); setLoading(true)

    try {
      // Upload images
      const fd = new FormData()
      images.forEach(img => fd.append('files', img.file))
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd })
      if (!uploadRes.ok) throw new Error('Image upload failed')
      const { urls } = await uploadRes.json()

      // Create product
      const productRes = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          price: parseFloat(form.price),
          category: form.category,
          description: form.description,
          images: JSON.stringify(urls),
          image_url: urls[0],
          status: 'AVAILABLE',
        }),
      })

      if (!productRes.ok) {
        const err = await productRes.json()
        throw new Error(err.error || 'Failed to create product')
      }

      router.push('/my-products')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)' }}>
      <Navbar />
      <div className="pt-20 pb-10 px-4 max-w-2xl mx-auto">
        <div className="glass-card p-8 animate-slide-up">
          <h1 className="font-display text-2xl text-gray-800 mb-1">Post a Product</h1>
          <p className="text-gray-400 text-sm mb-6">Fill in the details to list your item</p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl mb-5">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Image upload */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Product Images * <span className="text-gray-400 font-normal">({images.length}/5)</span>
              </label>
              <div
                ref={dropRef}
                onClick={() => fileRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={e => { e.preventDefault(); dropRef.current?.classList.add('border-brand-500','bg-brand-50') }}
                onDragLeave={() => dropRef.current?.classList.remove('border-brand-500','bg-brand-50')}
                className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer hover:border-brand-400 transition-colors"
              >
                <p className="text-gray-400 text-sm">📸 Click or drag images here (max 5, 5MB each)</p>
                <input ref={fileRef} type="file" accept="image/*" multiple className="hidden"
                  onChange={e => addFiles(Array.from(e.target.files || []))} />
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-4 gap-2 mt-3">
                  {images.map((img, i) => (
                    <div key={i} className="relative rounded-lg overflow-hidden aspect-square">
                      <Image src={img.preview} alt={`Preview ${i+1}`} fill className="object-cover" sizes="120px" />
                      {i === 0 && (
                        <span className="absolute top-1 left-1 bg-brand-500 text-white text-xs px-1.5 py-0.5 rounded font-bold">MAIN</span>
                      )}
                      <button type="button" onClick={() => removeImage(i)}
                        className="absolute top-1 right-1 bg-red-500 text-white w-5 h-5 rounded-full text-xs flex items-center justify-center hover:bg-red-600">
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Product Name *</label>
              <input required className="input-field" placeholder="e.g. Engineering Math Book" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Price (₱) *</label>
                <input required type="number" min="1" step="0.01" className="input-field" placeholder="150.00"
                  value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Category</label>
                <select className="input-field" value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  <option value="">Select category</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
              <textarea rows={4} className="input-field resize-none" placeholder="Describe your item..."
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => router.back()}
                className="btn-outline flex-1 py-3">Cancel</button>
              <button type="submit" disabled={loading}
                className="btn-primary flex-1 py-3 disabled:opacity-60">
                {loading ? 'Posting…' : '🚀 Post Product'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
