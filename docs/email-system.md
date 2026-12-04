# Transactional Email System

## Architecture (`src/lib/email/`)
- **Templates (`templates.ts`)**: Branded dark-luxury HTML layout compatible with major email clients + plain-text fallback for:
  - `BOOKING_CONFIRMED`
  - `BOOKING_PENDING` (when manual desk approval is enabled)
  - `SALON_NOTIFICATION` (sent to `SALON_NOTIFICATION_EMAIL` or `BusinessSetting.email`)
  - `BOOKING_CANCELLED`
  - `BOOKING_RESCHEDULED`
  - `REMINDER_24H` & `REMINDER_2H`
  - `CONTACT_INQUIRY`
- **Service (`service.ts`)**:
  - Persists every attempt in `EmailNotification` before calling Resend.
  - Decoupled from booking transactions: if Resend fails or `RESEND_API_KEY` is unset, the booking remains saved without duplicates, the failure is logged with `errorMessage`, and admins can retry from `/admin/settings`.
  - Scheduled reminders (`/api/cron/reminders`) are idempotent via `reminder24hSentAt` and `reminder2hSentAt` timestamps on `Appointment`.
