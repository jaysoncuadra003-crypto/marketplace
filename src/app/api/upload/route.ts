import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth'

const BUCKET = 'product-images'
const MAX_FILE_SIZE = 5 * 1024 * 1024   // 5MB
const MAX_FILES     = 5
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

// POST /api/upload — single or multiple image upload
// Replaces: ImageUploadController + FileUploadService
// Uploads to Supabase Storage instead of local disk
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Not logged in' }, { status: 401 })
  }

  try {
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const singleFile = formData.get('file') as File | null

    const filesToUpload = singleFile ? [singleFile] : files.slice(0, MAX_FILES)

    if (filesToUpload.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const urls: string[] = []

    for (const file of filesToUpload) {
      if (!file || file.size === 0) continue

      if (!ALLOWED_TYPES.includes(file.type)) {
        return NextResponse.json({ error: 'Only image files are allowed' }, { status: 400 })
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({ error: 'File size must not exceed 5MB' }, { status: 400 })
      }

      // Generate unique filename (mirrors FileUploadService UUID approach)
      const ext = file.name.split('.').pop() || 'jpg'
      const filename = `${session.id}/${crypto.randomUUID()}.${ext}`

      const arrayBuffer = await file.arrayBuffer()
      const buffer = new Uint8Array(arrayBuffer)

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filename, buffer, {
          contentType: file.type,
          upsert: false,
        })

      if (uploadError) {
        console.error('Upload error:', uploadError)
        return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 })
      }

      const { data: { publicUrl } } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(filename)

      urls.push(publicUrl)
    }

    if (singleFile) {
      return NextResponse.json({ url: urls[0] })
    }

    return NextResponse.json({ urls, count: urls.length })
  } catch (err) {
    console.error('Upload exception:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
