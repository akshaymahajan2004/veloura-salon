# Admin Dashboard & Security

## Authentication & Authorization
- Passwords hashed with random 16-byte salt + Node `crypto.scryptSync`, compared via `timingSafeEqual`.
- Failed logins increment `failedLoginAttempts`; 5 consecutive failures lock the account for 15 minutes (`lockedUntil`).
- Signed HS256 JWT stored in `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookie `veloura_admin_session`.
- `requireAdmin()` verifies both JWT signature and live `AdminUser.isActive` status in PostgreSQL on every protected API call and server layout render.
- Important administrative mutations write structured entries to `AuditLog`.

## Dashboard Modules (`/admin/*`)
- `/admin/dashboard`: Real PostgreSQL KPIs (today's schedule, upcoming count, monthly completed/cancellation rate, booked value, popular services, recent guests).
- `/admin/bookings`: Search, multi-filter ledger, status transitions, internal notes, manual booking creation.
- `/admin/calendar`: Day / Week / Month visual schedule with stylist filter and backend-validated rescheduling.
- `/admin/services`, `/admin/stylists`, `/admin/gallery`, `/admin/transformations`, `/admin/blog`, `/admin/reviews`, `/admin/settings`.
