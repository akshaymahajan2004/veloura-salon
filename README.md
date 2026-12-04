# Veloura — Luxury Salon Website & Appointment Booking Platform

A production-ready luxury hair salon and grooming atelier web application featuring an editorial dark-luxury storefront, real-time timezone-aware appointment booking engine with concurrency protection, transactional email notifications via Resend, optional Razorpay deposits, WhatsApp concierge integration, and a full Admin CMS & Calendar Dashboard.

> **Configurable Brand**: Update `NEXT_PUBLIC_SALON_NAME` in `.env` or edit your studio profile inside `/admin/settings` at any time.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Server Components, Route Handlers)
- **Language**: TypeScript (strict mode)
- **Styling & Motion**: Tailwind CSS v4 + Design Tokens (`src/styles/tokens.css`), Motion for React, Lucide Icons
- **Forms & Validation**: React Hook Form + Zod (client & server) + Sonner toasts
- **Database**: PostgreSQL + Prisma ORM
- **Authentication**: Salted `scrypt` password hashing + `HttpOnly` signed HS256 JWT sessions (`jose`) + RBAC + `AuditLog`
- **Emails**: Resend with persistent `EmailNotification` delivery queue & retry mechanism
- **Payments (Optional)**: Razorpay Orders API + HMAC-SHA256 payment & webhook signature verification
- **Testing**: Vitest (unit & real PostgreSQL integration tests)

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js `>= 20`
- `pnpm` (`npm i -g pnpm`)
- PostgreSQL `>= 15` (local, Docker, Neon, or Supabase)

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Configure Environment
Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and `AUTH_SECRET`:
```bash
cp .env.example .env
```

### 4. Generate Prisma Client, Migrate & Seed Demo Data
```bash
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```
> **Note**: `prisma/seed.ts` seeds **local development & demo data** only (and skips execution when `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true`). Client reviews (`Testimonial`) are intentionally left empty so no fabricated reviews ever appear.

Default development Admin login (created by `prisma/seed.ts`):
- URL: `/admin/login`
- Email: `admin@veloura.studio`
- Password: `VelouraAdmin!2026` *(change immediately in production)*

### 5. Run Development Server
```bash
pnpm dev
```

---

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start Next.js development server |
| `pnpm build` | Build production bundle |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Run TypeScript `tsc --noEmit` |
| `pnpm test` | Run Vitest unit & integration test suite |
| `pnpm db:migrate` | Run Prisma migrations in development |
| `pnpm db:deploy` | Apply migrations in production |
| `pnpm db:seed` | Seed development/demo database |

---

## External Integrations & Graceful Fallbacks

- **Resend (`RESEND_API_KEY`)**: When omitted, appointments still save cleanly and emails are logged as `FAILED` in `EmailNotification` so they can be retried from `/admin/settings` once configured.
- **Razorpay (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)**: When omitted, online payment options are cleanly hidden and the Pay-at-Salon flow remains active.
- **Cloudinary (`CLOUDINARY_*`)**: When omitted, `/api/admin/upload` validates image MIME type/size and writes to `public/uploads/` for local use; in production (e.g. Vercel), configure Cloudinary for persistent cloud media storage.
- **Scheduled Reminders (`CRON_SECRET`)**: Trigger `POST /api/cron/reminders` with header `Authorization: Bearer <CRON_SECRET>` (e.g., every 15 minutes via Vercel Cron) to dispatch idempotent 24-hour and 2-hour appointment reminders.

---

## Additional Documentation

- [Booking Engine & Concurrency Logic](./docs/booking-logic.md)
- [Email Notification System](./docs/email-system.md)
- [Admin Dashboard & Security](./docs/admin-dashboard.md)
- [Database Architecture](./docs/database-architecture.md)
- [Production Deployment Checklist](./docs/deployment-checklist.md)
