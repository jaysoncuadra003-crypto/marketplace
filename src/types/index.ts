// Matches Spring Boot User model
export type UserRole = 'BUYER' | 'SELLER' | 'ADMIN'

export interface User {
  id: number
  username: string
  email: string
  password?: string
  full_name: string | null
  role: UserRole
  phone_number: string | null
  facebook_profile: string | null
  gcash_number: string | null
  created_at: string
}

// Matches Spring Boot Product model
export type ProductStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD'

export interface Product {
  id: number
  name: string
  description: string | null
  price: number
  image_url: string | null
  images: string | null       // JSON array string: ["url1","url2"]
  user_id: number
  seller_name: string | null
  seller_contact: string | null
  gcash_number: string | null
  status: ProductStatus
  category: string | null
  like_count: number
  created_at: string
  updated_at: string
  // Joined user data
  user?: Pick<User, 'id' | 'username' | 'full_name' | 'facebook_profile' | 'gcash_number' | 'phone_number'>
}

// Matches Spring Boot Feedback model
export interface Feedback {
  id: number
  rating: number              // 1-5
  comment: string | null
  reviewer_id: number
  seller_id: number
  product_id: number | null
  created_at: string
  updated_at: string
  // Joined data
  reviewer?: Pick<User, 'id' | 'username' | 'full_name'>
  seller?: Pick<User, 'id' | 'username' | 'full_name'>
  product?: Pick<Product, 'id' | 'name'>
}

// Auth session stored in JWT cookie
export interface SessionUser {
  id: number
  username: string
  email: string
  role: UserRole
  full_name: string | null
}

// Seller rating stats (matches FeedbackService.getSellerRatingStats)
export interface SellerStats {
  averageRating: number
  totalReviews: number
  ratings: number[]           // [1star_count, 2star_count, ... 5star_count]
}

// Cart item (localStorage)
export interface CartItem {
  id: number
  name: string
  price: number
  imageUrl: string | null
  sellerName: string | null
}

// API response shapes
export interface ApiError {
  error: string
}

export interface ApiMessage {
  message: string
}

export interface LoginResponse {
  message: string
  user: SessionUser
}

export interface RegisterResponse {
  message: string
  user: SessionUser
}

export interface ProductsResponse {
  products: Product[]
  total: number
}
