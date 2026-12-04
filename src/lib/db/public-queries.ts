import { formatInTimeZone } from "date-fns-tz";
import { addDays } from "date-fns";
import { prisma } from "@/lib/db/prisma";
import { BRAND_DEFAULTS } from "@/lib/config/site";
import { computeAvailableSlotsForStylist } from "@/lib/booking/availability";
import type {
  BusinessHourItem,
  PublicArticleItem,
  PublicBusinessSettings,
  PublicGalleryItem,
  PublicPackageItem,
  PublicServiceItem,
  PublicStylistItem,
  PublicTestimonialItem,
  PublicTransformationItem,
} from "@/types";

export async function getPublicBusinessSettings(): Promise<PublicBusinessSettings> {
  const row = await prisma.businessSetting.findUnique({ where: { id: "default" } });
  if (!row) {
    return {
      salonName: BRAND_DEFAULTS.name,
      logoUrl: null,
      tagline: BRAND_DEFAULTS.tagline,
      address: BRAND_DEFAULTS.address,
      phone: BRAND_DEFAULTS.phone,
      whatsappNumber: BRAND_DEFAULTS.whatsapp,
      email: BRAND_DEFAULTS.email,
      instagramUrl: BRAND_DEFAULTS.instagramUrl,
      googleMapsUrl: BRAND_DEFAULTS.mapsUrl,
      timezone: BRAND_DEFAULTS.timezone,
      currency: BRAND_DEFAULTS.currency,
      slotIntervalMinutes: 30,
      defaultBufferMinutes: 15,
      minNoticeMinutes: 120,
      maxAdvanceDays: 60,
      cancellationWindowHours: 12,
      rescheduleWindowHours: 6,
      bookingConfirmationMode: "AUTO_CONFIRM",
      onlinePaymentsEnabled: false,
      paymentMode: "PAY_AT_SALON",
      depositPercentage: 30,
      cancellationPolicy:
        "Appointments may be cancelled or rescheduled up to 12 hours prior to the reserved time without charge.",
      reschedulingPolicy:
        "Rescheduling is available up to 6 hours before your appointment via your private management link.",
      lateArrivalPolicy:
        "Please arrive 10 minutes prior to your appointment. Arrivals more than 15 minutes late may require adjusting service scope.",
      depositPolicy:
        "Selected appointments or packages may require an advance deposit, applied in full toward your final service total.",
      noShowPolicy:
        "Missed appointments without prior notice may require a booking deposit for future reservations.",
    };
  }

  return {
    salonName: row.salonName,
    logoUrl: row.logoUrl,
    tagline: row.tagline,
    address: row.address,
    phone: row.phone,
    whatsappNumber: row.whatsappNumber,
    email: row.email,
    instagramUrl: row.instagramUrl,
    googleMapsUrl: row.googleMapsUrl,
    timezone: row.timezone,
    currency: row.currency,
    slotIntervalMinutes: row.slotIntervalMinutes,
    defaultBufferMinutes: row.defaultBufferMinutes,
    minNoticeMinutes: row.minNoticeMinutes,
    maxAdvanceDays: row.maxAdvanceDays,
    cancellationWindowHours: row.cancellationWindowHours,
    rescheduleWindowHours: row.rescheduleWindowHours,
    bookingConfirmationMode: row.bookingConfirmationMode,
    onlinePaymentsEnabled: row.onlinePaymentsEnabled,
    paymentMode: row.paymentMode,
    depositPercentage: row.depositPercentage,
    cancellationPolicy: row.cancellationPolicy,
    reschedulingPolicy: row.reschedulingPolicy,
    lateArrivalPolicy: row.lateArrivalPolicy,
    depositPolicy: row.depositPolicy,
    noShowPolicy: row.noShowPolicy,
  };
}

export async function getSalonBusinessHours(): Promise<BusinessHourItem[]> {
  const rows = await prisma.salonBusinessHours.findMany({
    orderBy: { dayOfWeek: "asc" },
  });
  return rows.map((r) => ({
    dayOfWeek: r.dayOfWeek,
    isOpen: r.isOpen,
    openTime: r.openTime,
    closeTime: r.closeTime,
  }));
}

export async function getPublicServices(options?: {
  featuredOnly?: boolean;
  bookableOnly?: boolean;
}): Promise<PublicServiceItem[]> {
  const rows = await prisma.service.findMany({
    where: {
      isActive: true,
      category: { isActive: true },
      ...(options?.featuredOnly ? { isFeatured: true } : {}),
      ...(options?.bookableOnly ? { bookingEnabled: true } : {}),
    },
    include: { category: true },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });

  return rows.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    categoryId: s.categoryId,
    categoryName: s.category.name,
    categorySlug: s.category.slug,
    description: s.description,
    inclusions: s.inclusions,
    imageUrl: s.imageUrl,
    priceMinor: s.priceMinor,
    discountedPriceMinor: s.discountedPriceMinor,
    durationMinutes: s.durationMinutes,
    bufferMinutes: s.bufferMinutes,
    isFeatured: s.isFeatured,
    bookingEnabled: s.bookingEnabled,
    displayOrder: s.displayOrder,
  }));
}

export async function getPublicServiceBySlug(slug: string): Promise<{
  service: PublicServiceItem;
  recommendedStylists: PublicStylistItem[];
} | null> {
  const row = await prisma.service.findFirst({
    where: { slug, isActive: true },
    include: {
      category: true,
      stylistServices: {
        include: {
          stylist: {
            include: { services: true },
          },
        },
      },
    },
  });

  if (!row) return null;

  const service: PublicServiceItem = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    categoryId: row.categoryId,
    categoryName: row.category.name,
    categorySlug: row.category.slug,
    description: row.description,
    inclusions: row.inclusions,
    imageUrl: row.imageUrl,
    priceMinor: row.priceMinor,
    discountedPriceMinor: row.discountedPriceMinor,
    durationMinutes: row.durationMinutes,
    bufferMinutes: row.bufferMinutes,
    isFeatured: row.isFeatured,
    bookingEnabled: row.bookingEnabled,
    displayOrder: row.displayOrder,
  };

  const recommendedStylists: PublicStylistItem[] = row.stylistServices
    .filter((ss) => ss.stylist.isActive)
    .map((ss) => ({
      id: ss.stylist.id,
      slug: ss.stylist.slug,
      name: ss.stylist.name,
      role: ss.stylist.role,
      bio: ss.stylist.bio,
      portraitUrl: ss.stylist.portraitUrl,
      specializations: ss.stylist.specializations,
      experienceLabel: ss.stylist.experienceLabel,
      instagramUrl: ss.stylist.instagramUrl,
      serviceIds: ss.stylist.services.map((s) => s.serviceId),
    }));

  return { service, recommendedStylists };
}

/**
 * Loads active stylists and computes genuine live availability today / next open slot
 * from database schedules, holidays, time offs, and existing appointments.
 */
export async function getPublicStylists(withLiveAvailability = true): Promise<PublicStylistItem[]> {
  const [stylists, settings, hours] = await Promise.all([
    prisma.stylist.findMany({
      where: { isActive: true },
      include: {
        services: true,
        schedules: true,
        breaks: true,
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
    getPublicBusinessSettings(),
    getSalonBusinessHours(),
  ]);

  if (!withLiveAvailability) {
    return stylists.map((st) => ({
      id: st.id,
      slug: st.slug,
      name: st.name,
      role: st.role,
      bio: st.bio,
      portraitUrl: st.portraitUrl,
      specializations: st.specializations,
      experienceLabel: st.experienceLabel,
      instagramUrl: st.instagramUrl,
      serviceIds: st.services.map((s) => s.serviceId),
    }));
  }

  const now = new Date();
  const windowEnd = addDays(now, 7);

  const [holidays, timeOffs, blockingAppointments] = await Promise.all([
    prisma.holiday.findMany(),
    prisma.stylistTimeOff.findMany({
      where: { endAt: { gt: now }, startAt: { lt: windowEnd } },
    }),
    prisma.appointment.findMany({
      where: {
        startAt: { lt: windowEnd },
        bufferEndAt: { gt: now },
        OR: [
          { status: { in: ["CONFIRMED", "COMPLETED"] } },
          {
            status: "PENDING",
            OR: [{ holdExpiresAt: null }, { holdExpiresAt: { gt: now } }],
          },
        ],
      },
      select: { stylistId: true, startAt: true, bufferEndAt: true },
    }),
  ]);

  const holidayMap = new Map(holidays.map((h) => [h.dateStr, h]));
  const hoursMap = new Map(hours.map((h) => [h.dayOfWeek, h]));

  return stylists.map((st) => {
    let isAvailableToday = false;
    let nextAvailableLabel: string | null = null;

    const stAppointments = blockingAppointments
      .filter((a) => a.stylistId === st.id)
      .map((a) => ({ startAt: a.startAt, endAt: a.bufferEndAt }));
    const stTimeOffs = timeOffs
      .filter((t) => t.stylistId === st.id)
      .map((t) => ({ startAt: t.startAt, endAt: t.endAt }));

    for (let offset = 0; offset <= 6; offset++) {
      const checkDate = addDays(now, offset);
      const dateStr = formatInTimeZone(checkDate, settings.timezone, "yyyy-MM-dd");
      const dayOfWeek = Number(formatInTimeZone(checkDate, settings.timezone, "i")) % 7;

      const salonDay = hoursMap.get(dayOfWeek) ?? {
        dayOfWeek,
        isOpen: false,
        openTime: "10:00",
        closeTime: "20:00",
      };
      const stSched = st.schedules.find((s) => s.dayOfWeek === dayOfWeek) ?? {
        isWorking: false,
        startTime: "10:00",
        endTime: "20:00",
      };
      const stBreaks = st.breaks
        .filter((b) => b.dayOfWeek === dayOfWeek)
        .map((b) => ({ startTime: b.startTime, endTime: b.endTime }));

      const slots = computeAvailableSlotsForStylist({
        dateStr,
        timezone: settings.timezone,
        now,
        serviceDurationMinutes: 45,
        serviceBufferMinutes: settings.defaultBufferMinutes,
        slotIntervalMinutes: settings.slotIntervalMinutes,
        minNoticeMinutes: settings.minNoticeMinutes,
        maxAdvanceDays: settings.maxAdvanceDays,
        salonDay,
        holiday: holidayMap.get(dateStr) ?? null,
        stylistSchedule: stSched,
        stylistBreaks: stBreaks,
        stylistTimeOffs: stTimeOffs,
        blockingAppointments: stAppointments,
      });

      if (slots.length > 0) {
        if (offset === 0) {
          isAvailableToday = true;
          nextAvailableLabel = `Today at ${slots[0].displayLabel}`;
        } else if (offset === 1) {
          nextAvailableLabel = `Tomorrow at ${slots[0].displayLabel}`;
        } else {
          const dayName = formatInTimeZone(checkDate, settings.timezone, "EEE, MMM d");
          nextAvailableLabel = `${dayName} · ${slots[0].displayLabel}`;
        }
        break;
      }
    }

    return {
      id: st.id,
      slug: st.slug,
      name: st.name,
      role: st.role,
      bio: st.bio,
      portraitUrl: st.portraitUrl,
      specializations: st.specializations,
      experienceLabel: st.experienceLabel,
      instagramUrl: st.instagramUrl,
      serviceIds: st.services.map((s) => s.serviceId),
      isAvailableToday,
      nextAvailableLabel,
    };
  });
}

export async function getPublicStylistBySlug(slug: string): Promise<{
  stylist: PublicStylistItem;
  services: PublicServiceItem[];
} | null> {
  const all = await getPublicStylists(true);
  const stylist = all.find((s) => s.slug === slug);
  if (!stylist) return null;

  const services = await prisma.service.findMany({
    where: { id: { in: stylist.serviceIds }, isActive: true },
    include: { category: true },
    orderBy: { displayOrder: "asc" },
  });

  return {
    stylist,
    services: services.map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      categoryId: s.categoryId,
      categoryName: s.category.name,
      categorySlug: s.category.slug,
      description: s.description,
      inclusions: s.inclusions,
      imageUrl: s.imageUrl,
      priceMinor: s.priceMinor,
      discountedPriceMinor: s.discountedPriceMinor,
      durationMinutes: s.durationMinutes,
      bufferMinutes: s.bufferMinutes,
      isFeatured: s.isFeatured,
      bookingEnabled: s.bookingEnabled,
      displayOrder: s.displayOrder,
    })),
  };
}

export async function getPublicGallery(limit?: number): Promise<PublicGalleryItem[]> {
  const rows = await prisma.galleryImage.findMany({
    where: { isActive: true },
    include: { stylist: { select: { name: true } } },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    ...(limit ? { take: limit } : {}),
  });
  return rows.map((g) => ({
    id: g.id,
    title: g.title,
    category: g.category,
    imageUrl: g.imageUrl,
    description: g.description,
    stylistName: g.stylist?.name ?? null,
    isFeatured: g.isFeatured,
    displayOrder: g.displayOrder,
  }));
}

export async function getPublicTransformations(): Promise<PublicTransformationItem[]> {
  const rows = await prisma.transformation.findMany({
    where: { isActive: true },
    include: { stylist: { select: { name: true } } },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
  });
  return rows.map((t) => ({
    id: t.id,
    title: t.title,
    beforeImageUrl: t.beforeImageUrl,
    afterImageUrl: t.afterImageUrl,
    serviceType: t.serviceType,
    stylistName: t.stylist?.name ?? null,
    description: t.description,
    displayOrder: t.displayOrder,
  }));
}

export async function getPublicPackages(): Promise<PublicPackageItem[]> {
  const rows = await prisma.packageOffer.findMany({
    where: { isActive: true },
    include: { service: { select: { slug: true } } },
    orderBy: [{ displayOrder: "asc" }],
  });
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    subtitle: p.subtitle,
    priceMinor: p.priceMinor,
    durationMinutes: p.durationMinutes,
    inclusions: p.inclusions,
    isFeatured: p.isFeatured,
    serviceSlug: p.service?.slug ?? null,
  }));
}

export async function getPublicArticles(limit?: number): Promise<PublicArticleItem[]> {
  const rows = await prisma.blogPost.findMany({
    where: { status: "PUBLISHED" },
    include: { category: true },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    ...(limit ? { take: limit } : {}),
  });
  return rows.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    content: a.content,
    coverImageUrl: a.coverImageUrl,
    categoryName: a.category.name,
    categorySlug: a.category.slug,
    authorName: a.authorName,
    publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
    readingTimeMinutes: a.readingTimeMinutes,
    seoTitle: a.seoTitle,
    seoDescription: a.seoDescription,
  }));
}

export async function getPublicArticleBySlug(slug: string): Promise<PublicArticleItem | null> {
  const a = await prisma.blogPost.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { category: true },
  });
  if (!a) return null;
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    content: a.content,
    coverImageUrl: a.coverImageUrl,
    categoryName: a.category.name,
    categorySlug: a.category.slug,
    authorName: a.authorName,
    publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
    readingTimeMinutes: a.readingTimeMinutes,
    seoTitle: a.seoTitle,
    seoDescription: a.seoDescription,
  };
}

export async function getPublicTestimonials(): Promise<PublicTestimonialItem[]> {
  const rows = await prisma.testimonial.findMany({
    where: { isApproved: true, isVisible: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.id,
    customerName: r.customerName,
    rating: r.rating,
    reviewText: r.reviewText,
    source: r.source,
    avatarUrl: r.avatarUrl,
    createdAt: r.createdAt.toISOString(),
  }));
}
