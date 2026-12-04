export type AppointmentStatusType =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW"
  | "REJECTED";

export type PaymentModeType = "PAY_AT_SALON" | "DEPOSIT" | "FULL_PAYMENT";

export type BookingConfirmationModeType = "AUTO_CONFIRM" | "MANUAL_APPROVAL";

export interface PublicBusinessSettings {
  salonName: string;
  logoUrl: string | null;
  tagline: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  instagramUrl: string | null;
  googleMapsUrl: string | null;
  timezone: string;
  currency: string;
  slotIntervalMinutes: number;
  defaultBufferMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  cancellationWindowHours: number;
  rescheduleWindowHours: number;
  bookingConfirmationMode: BookingConfirmationModeType;
  onlinePaymentsEnabled: boolean;
  paymentMode: PaymentModeType;
  depositPercentage: number;
  cancellationPolicy: string;
  reschedulingPolicy: string;
  lateArrivalPolicy: string;
  depositPolicy: string;
  noShowPolicy: string;
}

export interface BusinessHourItem {
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  isOpen: boolean;
  openTime: string; // "HH:mm"
  closeTime: string; // "HH:mm"
}

export interface PublicServiceItem {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  description: string;
  inclusions: string[];
  imageUrl: string | null;
  priceMinor: number;
  discountedPriceMinor: number | null;
  durationMinutes: number;
  bufferMinutes: number;
  isFeatured: boolean;
  bookingEnabled: boolean;
  displayOrder: number;
}

export interface PublicStylistItem {
  id: string;
  slug: string;
  name: string;
  role: string;
  bio: string;
  portraitUrl: string | null;
  specializations: string[];
  experienceLabel: string | null;
  instagramUrl: string | null;
  serviceIds: string[];
  isAvailableToday?: boolean;
  nextAvailableLabel?: string | null;
}

export interface PublicTransformationItem {
  id: string;
  title: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  serviceType: string;
  stylistName: string | null;
  description: string | null;
  displayOrder: number;
}

export interface PublicGalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  description: string | null;
  stylistName: string | null;
  isFeatured: boolean;
  displayOrder: number;
}

export interface PublicPackageItem {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  priceMinor: number;
  durationMinutes: number;
  inclusions: string[];
  isFeatured: boolean;
  serviceSlug: string | null;
}

export interface PublicArticleItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  categoryName: string;
  categorySlug: string;
  authorName: string;
  publishedAt: string | null;
  readingTimeMinutes: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface PublicTestimonialItem {
  id: string;
  customerName: string;
  rating: number;
  reviewText: string;
  source: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface AvailableSlot {
  startIso: string; // UTC ISO timestamp
  endIso: string; // UTC ISO timestamp
  localTime: string; // "10:30"
  displayLabel: string; // "10:30 AM"
  stylistIds: string[];
}

