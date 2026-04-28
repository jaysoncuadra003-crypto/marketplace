# QCU Marketplace — Next.js 15

> Migrated from Spring Boot to Next.js 15 + Supabase + Tailwind CSS

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router, Turbopack) |
| Database | Supabase (PostgreSQL) |
| Auth | JWT cookies (Web Crypto API) |
| Storage | Supabase Storage |
| Styling | Tailwind CSS |
| Deployment | Vercel |

---

## Spring Boot → Next.js Mapping

| Spring Boot | Next.js |
|-------------|---------|
| `AuthController` | `src/app/api/auth/*/route.ts` |
| `ProductController` | `src/app/api/products/route.ts` + `[id]/route.ts` |
| `UserController` | `src/app/api/users/[id]/route.ts` |
| `FeedbackController` | `src/app/api/feedback/route.ts` |
| `ImageUploadController` | `src/app/api/upload/route.ts` |
| `HttpSession` | JWT cookie via `jose` |
| `FileUploadService` | Supabase Storage |
| MySQL (application.properties) | Supabase PostgreSQL |
| `index.html` (swipe UI) | `src/app/page.tsx` |
| `login.html` | `src/app/(auth)/login/page.tsx` |
| `register.html` | `src/app/(auth)/register/page.tsx` |
| `post-product.html` | `src/app/(app)/post-product/page.tsx` |
| `my-products.html` | `src/app/(app)/my-products/page.tsx` |
| `product-details.html` | `src/app/(app)/product/[id]/page.tsx` |
| `search.html` | `src/app/(app)/search/page.tsx` |
| `cart.html` | `src/app/(app)/cart/page.tsx` |
| `profile.html` | `src/app/(app)/profile/page.tsx` |
| `profile.html?id=X` | `src/app/(app)/profile/[id]/page.tsx` |
| `edit-profile.html` | `src/app/(app)/profile/edit/page.tsx` |

---

## Setup Instructions

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) → **New project**
2. Note your **Project URL** and **anon key** (Settings → API)
3. Note your **service role key** (Settings → API → Secret)

### 2. Run Database Migration

In **Supabase Dashboard → SQL Editor**, paste and run `supabase-migration.sql`

### 3. Create Storage Bucket

In **Supabase Dashboard → Storage**:
- Click **New bucket**
- Name: `product-images`
- Check **Public bucket** → Save

### 4. Install Dependencies

```bash
cd qcu-marketplace
npm install
```

### 5. Configure Environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
JWT_SECRET=your-random-secret-here
```

Generate JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 6. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Add environment variables in **Vercel Dashboard → Settings → Environment Variables**.

---

## Password Compatibility

Passwords are hashed with **SHA-256** (same as the original Spring Boot `UserService`).  
Existing users migrated from the old MySQL database will still be able to log in.

---

## Features

- ✅ Swipe-based product browsing (like/skip)
- ✅ Product listing with multiple images
- ✅ Search & category filtering
- ✅ User registration & login (JWT session)
- ✅ Seller profile pages with reviews
- ✅ Star rating / feedback system
- ✅ Cart (localStorage)
- ✅ Image upload to Supabase Storage
- ✅ Product status management (Available/Reserved/Sold)
- ✅ Trending products (by likes)
