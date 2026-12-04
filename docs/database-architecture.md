# Database Architecture (`prisma/schema.prisma`)

- **Currency Representation**: All monetary fields (`priceMinor`, `discountedPriceMinor`, `depositRequiredMinor`, `amountMinor`) use 32-bit integers in minor currency units (e.g. paise / cents) to eliminate floating-point rounding drift.
- **Core Scheduling Tables**: `ServiceCategory`, `Service`, `Stylist`, `StylistService`, `StylistSchedule`, `StylistBreak`, `StylistTimeOff`, `SalonBusinessHours`, `Holiday`, `Appointment`, `BookingToken`.
- **Operations & CMS Tables**: `AdminUser`, `Customer`, `Payment`, `EmailNotification`, `GalleryImage`, `Transformation`, `PackageOffer`, `Testimonial`, `BlogCategory`, `BlogPost`, `BusinessSetting`, `ContactSubmission`, `AuditLog`.
- **Indexes**: Composite index on `Appointment(stylistId, startAt, bufferEndAt, status)` keeps overlap and calendar queries fast.
