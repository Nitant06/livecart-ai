# LiveCart AI — System Architecture

## Problem

Indian YouTube/Instagram Live sellers manually process hundreds of WhatsApp orders and UPI screenshots, causing stock mistakes and fake/reused UTR payment fraud.

## Tech Stack

- Full-Stack: Next.js 16 (App Router, TypeScript, Tailwind CSS)
- Database: PostgreSQL (Neon) + Drizzle ORM
- Caching & Rate Limiting: Upstash Redis
- AI Engine: Google Gemini API (Multimodal UPI + Hinglish parser)
- Storage & Hosting: Cloudinary + Vercel

## Database Schema (PostgreSQL)

1. sellers: id, shop_name, slug (unique), email (unique), password_hash, whatsapp_number, upi_id, created_at
2. products: id, seller_id (FK), code, title, price_inr, sizes, stock_qty, image_url, is_active, created_at
3. orders: id, seller_id (FK), product_id (FK), buyer_name, buyer_phone, raw_message, selected_size, quantity, expected_amount, extracted_amount, utr_number (indexed), screenshot_url, status (PENDING | VERIFIED | FLAGGED_DUPLICATE | AMOUNT_MISMATCH), created_at

## Core API Endpoints

- POST /api/auth/register & /api/auth/login (JWT in HTTP-only cookie)
- GET/POST /api/products (Redis-cached public catalog + Seller CRUD)
- POST /api/orders/verify (Rate-limited Gemini Vision + Duplicate UTR check + Atomic stock deduction)
- GET/PATCH /api/orders (Seller dashboard & WhatsApp confirmation link)
