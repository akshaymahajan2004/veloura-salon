# Booking Engine & Concurrency Architecture

## Slot Availability (`src/lib/booking/availability.ts`)
Availability is always calculated on the server using the studio's configured `BusinessSetting.timezone` (e.g. `Asia/Kolkata`):
1. Rejects dates in the past or beyond `maxAdvanceDays` in the studio's local calendar.
2. Applies `SalonBusinessHours` for the day of week and overrides with any `Holiday` entry (`isClosed` or custom `openTime`/`closeTime`).
3. Intersects salon opening window with each qualified `StylistSchedule` window.
4. Steps in `slotIntervalMinutes` increments where `slotEnd = slotStart + service.durationMinutes` fits inside the window.
5. Filters out slots violating `minNoticeMinutes`, `StylistBreak` windows, `StylistTimeOff` ranges, and blocking `Appointment` intervals `[startAt, bufferEndAt)`.

## Blocking vs. Non-Blocking Statuses
- **Blocks slots**: `CONFIRMED`, `COMPLETED`, and `PENDING` (when `holdExpiresAt` is null or `> now`).
- **Releases slots**: `CANCELLED`, `REJECTED`, `NO_SHOW`, and expired `PENDING` payment holds.

## Double-Booking Protection (`src/lib/booking/service.ts`)
`createBookingTransactional` wraps reservation creation inside `prisma.$transaction`:
1. Acquires a transaction-scoped PostgreSQL advisory lock per candidate stylist (`SELECT pg_advisory_xact_lock(hashtext(stylistId))`).
2. Re-queries time-offs and overlapping appointments inside the lock and re-runs `computeAvailableSlotsForStylist`.
3. Returns HTTP `409 SLOT_CONFLICT` if the slot was taken concurrently, prompting the user to pick another open time.
