import "dotenv/config";
import { PrismaClient, AdminRole, ArticleStatus, BookingConfirmationMode, PaymentMode } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
    console.log("Skipping demo seed in production unless ALLOW_DEMO_SEED=true.");
    return;
  }

  console.log("Seeding Veloura development & demo database...");

  // 1. Admin User (Development Demo Account)
  const adminEmail = process.env.DEMO_ADMIN_EMAIL || "admin@veloura.studio";
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD || "VelouraAdmin!2026";
  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: "Studio Director",
      passwordHash: hashPassword(adminPassword),
      role: AdminRole.OWNER,
      isActive: true,
    },
  });

  // 2. Business Settings
  await prisma.businessSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      salonName: process.env.NEXT_PUBLIC_SALON_NAME || "Veloura",
      tagline: "Precision grooming. Personal style. An experience worth coming back for.",
      address:
        process.env.NEXT_PUBLIC_SALON_ADDRESS ||
        "42 Altamount Road, Cumballa Hill, Mumbai 400026",
      phone: process.env.NEXT_PUBLIC_SALON_PHONE || "+91 98200 00000",
      whatsappNumber: process.env.NEXT_PUBLIC_SALON_WHATSAPP || "919820000000",
      email: process.env.SALON_NOTIFICATION_EMAIL || "concierge@veloura.example.com",
      instagramUrl: "https://instagram.com",
      googleMapsUrl:
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_URL ||
        "https://maps.google.com/?q=Altamount+Road+Mumbai",
      timezone: "Asia/Kolkata",
      currency: "INR",
      slotIntervalMinutes: 30,
      defaultBufferMinutes: 15,
      minNoticeMinutes: 120,
      maxAdvanceDays: 60,
      cancellationWindowHours: 12,
      rescheduleWindowHours: 6,
      pendingExpirationMinutes: 15,
      bookingConfirmationMode: BookingConfirmationMode.AUTO_CONFIRM,
      onlinePaymentsEnabled: false,
      paymentMode: PaymentMode.PAY_AT_SALON,
      depositPercentage: 30,
      reminder24hEnabled: true,
      reminder2hEnabled: true,
    },
  });

  // 3. Salon Business Hours (Closed Mondays, Open Tue-Sun)
  const hoursData = [
    { dayOfWeek: 0, isOpen: true, openTime: "10:00", closeTime: "19:00" }, // Sun
    { dayOfWeek: 1, isOpen: false, openTime: "10:00", closeTime: "20:00" }, // Mon (Closed)
    { dayOfWeek: 2, isOpen: true, openTime: "10:00", closeTime: "20:00" }, // Tue
    { dayOfWeek: 3, isOpen: true, openTime: "10:00", closeTime: "20:00" }, // Wed
    { dayOfWeek: 4, isOpen: true, openTime: "10:00", closeTime: "20:00" }, // Thu
    { dayOfWeek: 5, isOpen: true, openTime: "10:00", closeTime: "21:00" }, // Fri
    { dayOfWeek: 6, isOpen: true, openTime: "09:30", closeTime: "21:00" }, // Sat
  ];

  for (const h of hoursData) {
    await prisma.salonBusinessHours.upsert({
      where: { dayOfWeek: h.dayOfWeek },
      update: h,
      create: h,
    });
  }

  // 4. Service Categories
  const categoryDefinitions = [
    {
      name: "Haircut & Styling",
      slug: "haircut-styling",
      description: "Architectural cuts tailored to cranial structure, texture, and daily movement.",
      displayOrder: 1,
    },
    {
      name: "Beard Grooming",
      slug: "beard-grooming",
      description: "Hot-towel razor precision, botanical conditioning, and sculpted contours.",
      displayOrder: 2,
    },
    {
      name: "Hair Treatments",
      slug: "hair-treatments",
      description: "Restorative bond therapy, scalp oxygenation, and deep keratin infusions.",
      displayOrder: 3,
    },
    {
      name: "Hair Color",
      slug: "hair-color",
      description: "Dimensional balayage, tonal glossing, and seamless grey blending.",
      displayOrder: 4,
    },
    {
      name: "Facial & Skincare",
      slug: "facial-skincare",
      description: "Calm, clinical-botanical skin rituals engineered for clarity and tone.",
      displayOrder: 5,
    },
    {
      name: "Premium Packages",
      slug: "premium-packages",
      description: "Uninterrupted multi-ritual sessions combining cut, beard, and restorative care.",
      displayOrder: 6,
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoryDefinitions) {
    const record = await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        displayOrder: cat.displayOrder,
        isActive: true,
      },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 5. Services (Prices in paise / minor units — demo pricing clearly editable in Admin)
  const servicesData = [
    {
      slug: "bespoke-architectural-cut",
      name: "Bespoke Architectural Cut",
      categorySlug: "haircut-styling",
      description:
        "Comprehensive consultation, invigorating wash ritual, precision scissor-and-razor shaping tailored to bone structure, and editorial blow-dry finish.",
      inclusions: [
        "1-on-1 structural consultation",
        "Botanical cleanse & scalp massage",
        "Precision cut & dry detailing",
        "Tailored styling finish",
      ],
      imageUrl: "/images/brand-craft.jpg",
      priceMinor: 240000, // INR 2,400
      discountedPriceMinor: null,
      durationMinutes: 60,
      bufferMinutes: 15,
      isFeatured: true,
      displayOrder: 1,
    },
    {
      slug: "signature-beard-sculpture",
      name: "Signature Beard Sculpture & Hot Towel",
      categorySlug: "beard-grooming",
      description:
        "Steam-infused essential oil compresses, straight-razor cheek and neckline definition, scissor graduation, and cold-pressed cedar beard serum.",
      inclusions: [
        "Eucalyptus hot-towel wrap",
        "Straight-razor perimeter precision",
        "Balanced length graduation",
        "Soothing post-shave balm",
      ],
      imageUrl: "/images/service-beard.jpg",
      priceMinor: 150000, // INR 1,500
      discountedPriceMinor: null,
      durationMinutes: 45,
      bufferMinutes: 15,
      isFeatured: true,
      displayOrder: 2,
    },
    {
      slug: "dimensional-gloss-balayage",
      name: "Dimensional Gloss & Balayage",
      categorySlug: "hair-color",
      description:
        "Hand-painted tonal placement paired with ammonia-free luminous glossing to enhance depth, movement, and natural light reflection.",
      inclusions: [
        "Custom pigment formulation",
        "Bond-protecting additive",
        "Luminous tonal glaze",
        "Signature blowout finish",
      ],
      imageUrl: "/images/service-color.jpg",
      priceMinor: 680000, // INR 6,800
      discountedPriceMinor: null,
      durationMinutes: 120,
      bufferMinutes: 15,
      isFeatured: true,
      displayOrder: 3,
    },
    {
      slug: "botanical-scalp-restoration",
      name: "Botanical Scalp & Bond Ritual",
      categorySlug: "hair-treatments",
      description:
        "Micro-mist oxygenation, gentle enzymatic exfoliation, and peptide keratin mask designed to restore elasticity and calm scalp tension.",
      inclusions: [
        "Micro-mist steam opening",
        "Acupressure scalp therapy",
        "Peptide bond mask infusion",
        "Silky thermal seal",
      ],
      imageUrl: "/images/gallery-apothecary.jpg",
      priceMinor: 320000, // INR 3,200
      discountedPriceMinor: null,
      durationMinutes: 60,
      bufferMinutes: 15,
      isFeatured: false,
      displayOrder: 4,
    },
    {
      slug: "obsidian-detox-facial",
      name: "Obsidian Clarifying Facial",
      categorySlug: "facial-skincare",
      description:
        "Lymphatic facial drainage, mineral clay purification, and hyaluronic barrier hydration crafted to refresh fatigued skin.",
      inclusions: [
        "Warm towel pore prep",
        "Ultrasonic gentle extraction",
        "Sculpting lymphatic massage",
        "Barrier-repair serum lock",
      ],
      imageUrl: "/images/hero-studio.jpg",
      priceMinor: 350000, // INR 3,500
      discountedPriceMinor: null,
      durationMinutes: 60,
      bufferMinutes: 15,
      isFeatured: true,
      displayOrder: 5,
    },
    {
      slug: "the-veloura-executive-session",
      name: "The Executive Full Ritual",
      categorySlug: "premium-packages",
      description:
        "Our flagship unhurried 90-minute grooming session uniting the Bespoke Architectural Cut, Hot-Towel Beard Sculpture, and Express Clarifying Facial.",
      inclusions: [
        "Bespoke Architectural Cut",
        "Hot-Towel Beard Sculpture",
        "Express Obsidian Facial",
        "Single-origin espresso or herbal infusion",
      ],
      imageUrl: "/images/service-beard.jpg",
      priceMinor: 490000, // INR 4,900
      discountedPriceMinor: 440000, // INR 4,400
      durationMinutes: 90,
      bufferMinutes: 15,
      isFeatured: true,
      displayOrder: 6,
    },
  ];

  const serviceMap = new Map<string, string>();
  for (const s of servicesData) {
    const categoryId = categoryMap.get(s.categorySlug)!;
    const record = await prisma.service.upsert({
      where: { slug: s.slug },
      update: {
        name: s.name,
        categoryId,
        description: s.description,
        inclusions: s.inclusions,
        imageUrl: s.imageUrl,
        priceMinor: s.priceMinor,
        discountedPriceMinor: s.discountedPriceMinor,
        durationMinutes: s.durationMinutes,
        bufferMinutes: s.bufferMinutes,
        isFeatured: s.isFeatured,
        displayOrder: s.displayOrder,
        isActive: true,
        bookingEnabled: true,
      },
      create: {
        slug: s.slug,
        name: s.name,
        categoryId,
        description: s.description,
        inclusions: s.inclusions,
        imageUrl: s.imageUrl,
        priceMinor: s.priceMinor,
        discountedPriceMinor: s.discountedPriceMinor,
        durationMinutes: s.durationMinutes,
        bufferMinutes: s.bufferMinutes,
        isFeatured: s.isFeatured,
        displayOrder: s.displayOrder,
      },
    });
    serviceMap.set(s.slug, record.id);
  }

  // 6. Stylists (Demo profiles — editable in Admin)
  const stylistsData = [
    {
      slug: "arjun-mehta",
      name: "Arjun Mehta",
      role: "Creative Director & Master Stylist",
      bio: "Known for architectural precision and effortless grow-out silhouettes, Arjun approaches every cut through natural growth patterns and facial proportion.",
      portraitUrl: "/images/stylist-arjun.jpg",
      specializations: ["Architectural Cuts", "Textured Crops", "Editorial Styling"],
      experienceLabel: "London & Mumbai Editorial Circuit",
      instagramUrl: "https://instagram.com",
      displayOrder: 1,
      serviceSlugs: [
        "bespoke-architectural-cut",
        "signature-beard-sculpture",
        "the-veloura-executive-session",
      ],
    },
    {
      slug: "elena-kapoor",
      name: "Elena Kapoor",
      role: "Lead Colourist & Gloss Specialist",
      bio: "Elena crafts lived-in dimensional colour and luminous ammonia-free glazes that preserve hair integrity and catch natural light subtly.",
      portraitUrl: "/images/service-color.jpg",
      specializations: ["Dimensional Balayage", "Tonal Glossing", "Bond Restoration"],
      experienceLabel: "Master Colour Atelier",
      instagramUrl: "https://instagram.com",
      displayOrder: 2,
      serviceSlugs: [
        "bespoke-architectural-cut",
        "dimensional-gloss-balayage",
        "botanical-scalp-restoration",
      ],
    },
    {
      slug: "marcus-desai",
      name: "Marcus Desai",
      role: "Senior Barber & Ritual Specialist",
      bio: "Blending classic straight-razor craft with calm botanical skin therapy, Marcus leads our hot-towel beard sculpting and clarifying facial rituals.",
      portraitUrl: "/images/service-beard.jpg",
      specializations: ["Hot-Towel Shaves", "Beard Architecture", "Skin Rituals"],
      experienceLabel: "Traditional Razor Craft",
      instagramUrl: "https://instagram.com",
      displayOrder: 3,
      serviceSlugs: [
        "bespoke-architectural-cut",
        "signature-beard-sculpture",
        "obsidian-detox-facial",
        "the-veloura-executive-session",
      ],
    },
  ];

  for (const st of stylistsData) {
    const stylist = await prisma.stylist.upsert({
      where: { slug: st.slug },
      update: {
        name: st.name,
        role: st.role,
        bio: st.bio,
        portraitUrl: st.portraitUrl,
        specializations: st.specializations,
        experienceLabel: st.experienceLabel,
        instagramUrl: st.instagramUrl,
        displayOrder: st.displayOrder,
        isActive: true,
      },
      create: {
        slug: st.slug,
        name: st.name,
        role: st.role,
        bio: st.bio,
        portraitUrl: st.portraitUrl,
        specializations: st.specializations,
        experienceLabel: st.experienceLabel,
        instagramUrl: st.instagramUrl,
        displayOrder: st.displayOrder,
      },
    });

    // Qualified services
    for (const sSlug of st.serviceSlugs) {
      const serviceId = serviceMap.get(sSlug);
      if (serviceId) {
        await prisma.stylistService.upsert({
          where: { stylistId_serviceId: { stylistId: stylist.id, serviceId } },
          update: {},
          create: { stylistId: stylist.id, serviceId },
        });
      }
    }

    // Weekly schedule (matches salon hours; off Monday)
    for (const h of hoursData) {
      await prisma.stylistSchedule.upsert({
        where: { stylistId_dayOfWeek: { stylistId: stylist.id, dayOfWeek: h.dayOfWeek } },
        update: {
          isWorking: h.isOpen,
          startTime: h.openTime,
          endTime: h.closeTime,
        },
        create: {
          stylistId: stylist.id,
          dayOfWeek: h.dayOfWeek,
          isWorking: h.isOpen,
          startTime: h.openTime,
          endTime: h.closeTime,
        },
      });
    }

    // Mid-day break (13:30 - 14:15 Tue-Sun)
    const existingBreaks = await prisma.stylistBreak.count({ where: { stylistId: stylist.id } });
    if (existingBreaks === 0) {
      await prisma.stylistBreak.createMany({
        data: [0, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
          stylistId: stylist.id,
          dayOfWeek,
          startTime: "13:30",
          endTime: "14:15",
          label: "Studio Midday Pause",
        })),
      });
    }
  }

  // 7. Packages (Pricing Tiers)
  const packagesData = [
    {
      slug: "essential-ritual",
      name: "Essential",
      subtitle: "Precision Cut & Refresh",
      priceMinor: 240000,
      durationMinutes: 60,
      inclusions: [
        "Personal style consultation",
        "Botanical cleanse & scalp massage",
        "Bespoke architectural haircut",
        "Finished styling & maintenance notes",
      ],
      isFeatured: false,
      serviceSlug: "bespoke-architectural-cut",
      displayOrder: 1,
    },
    {
      slug: "signature-ritual",
      name: "Signature",
      subtitle: "Cut, Beard & Hot Towel",
      priceMinor: 360000,
      durationMinutes: 75,
      inclusions: [
        "Bespoke architectural haircut",
        "Eucalyptus hot-towel beard sculpture",
        "Straight-razor neckline refinement",
        "Botanical oil & cooling tonic finish",
      ],
      isFeatured: true,
      serviceSlug: "the-veloura-executive-session",
      displayOrder: 2,
    },
    {
      slug: "executive-ritual",
      name: "Executive",
      subtitle: "Complete Studio Restoration",
      priceMinor: 490000,
      durationMinutes: 90,
      inclusions: [
        "Private 90-minute uninterrupted suite",
        "Bespoke cut & hot-towel beard ritual",
        "Express Obsidian clarifying facial",
        "Peptide scalp conditioning infusion",
      ],
      isFeatured: false,
      serviceSlug: "the-veloura-executive-session",
      displayOrder: 3,
    },
  ];

  for (const pkg of packagesData) {
    await prisma.packageOffer.upsert({
      where: { slug: pkg.slug },
      update: {
        name: pkg.name,
        subtitle: pkg.subtitle,
        priceMinor: pkg.priceMinor,
        durationMinutes: pkg.durationMinutes,
        inclusions: pkg.inclusions,
        isFeatured: pkg.isFeatured,
        serviceId: serviceMap.get(pkg.serviceSlug) ?? null,
        displayOrder: pkg.displayOrder,
      },
      create: {
        slug: pkg.slug,
        name: pkg.name,
        subtitle: pkg.subtitle,
        priceMinor: pkg.priceMinor,
        durationMinutes: pkg.durationMinutes,
        inclusions: pkg.inclusions,
        isFeatured: pkg.isFeatured,
        serviceId: serviceMap.get(pkg.serviceSlug) ?? null,
        displayOrder: pkg.displayOrder,
      },
    });
  }

  // 8. Gallery Images
  const existingGallery = await prisma.galleryImage.count();
  if (existingGallery === 0) {
    const arjun = await prisma.stylist.findUnique({ where: { slug: "arjun-mehta" } });
    const elena = await prisma.stylist.findUnique({ where: { slug: "elena-kapoor" } });
    const marcus = await prisma.stylist.findUnique({ where: { slug: "marcus-desai" } });

    await prisma.galleryImage.createMany({
      data: [
        {
          title: "Obsidian Studio Sanctuary",
          category: "Salon Interior",
          imageUrl: "/images/hero-studio.jpg",
          description: "Warm copper pendant lighting and backlit architectural stations at dusk.",
          isFeatured: true,
          displayOrder: 1,
        },
        {
          title: "Precision Shear Detailing",
          category: "Haircut Styles",
          imageUrl: "/images/brand-craft.jpg",
          description: "Dry-cutting natural curl movement with Japanese matte-black shears.",
          stylistId: arjun?.id,
          isFeatured: true,
          displayOrder: 2,
        },
        {
          title: "Hot-Towel Razor Ritual",
          category: "Beard Styles",
          imageUrl: "/images/service-beard.jpg",
          description: "Eucalyptus steam prep and hand-honed straight razor finishing.",
          stylistId: marcus?.id,
          isFeatured: true,
          displayOrder: 3,
        },
        {
          title: "Luminous Caramel Balayage",
          category: "Treatments",
          imageUrl: "/images/service-color.jpg",
          description: "Soft warm ribbon highlights sealed with an ammonia-free botanical gloss.",
          stylistId: elena?.id,
          isFeatured: true,
          displayOrder: 4,
        },
        {
          title: "Tailored Executive Silhouette",
          category: "Haircut Styles",
          imageUrl: "/images/stylist-arjun.jpg",
          description: "Clean temple graduation balanced with natural crown volume.",
          stylistId: arjun?.id,
          isFeatured: false,
          displayOrder: 5,
        },
        {
          title: "Apothecary Formulations",
          category: "Treatments",
          imageUrl: "/images/gallery-apothecary.jpg",
          description: "Small-batch botanical oils and straight-razor instruments on dark slate.",
          stylistId: marcus?.id,
          isFeatured: false,
          displayOrder: 6,
        },
      ],
    });
  }

  // 9. Transformation (Pixel-aligned studio finish study)
  const existingTransformations = await prisma.transformation.count();
  if (existingTransformations === 0) {
    const elena = await prisma.stylist.findUnique({ where: { slug: "elena-kapoor" } });
    await prisma.transformation.create({
      data: {
        title: "Luminous Warmth & Gloss Finish",
        beforeImageUrl: "/images/transform-raw.jpg",
        afterImageUrl: "/images/service-color.jpg",
        serviceType: "Dimensional Gloss & Balayage",
        stylistId: elena?.id,
        description:
          "Tonal neutralisation and warm caramel gloss glaze restoring mirror-like light reflection without altering natural depth.",
        displayOrder: 1,
        isActive: true,
      },
    });
  }

  // 10. Grooming Journal Categories & Articles
  const journalCats = [
    { name: "Haircare & Craft", slug: "haircare-craft" },
    { name: "Beard & Skin", slug: "beard-skin" },
    { name: "Studio Rituals", slug: "studio-rituals" },
  ];
  const jCatMap = new Map<string, string>();
  for (const jc of journalCats) {
    const rec = await prisma.blogCategory.upsert({
      where: { slug: jc.slug },
      update: { name: jc.name },
      create: jc,
    });
    jCatMap.set(jc.slug, rec.id);
  }

  const articlesData = [
    {
      slug: "why-how-your-haircut-grows-out-matters-most",
      title: "Why How a Haircut Grows Out Matters More Than Day One",
      excerpt:
        "True precision cutting is measured in week four, not minute forty. Here is how internal weight distribution keeps a silhouette effortless.",
      content: `A thoughtful haircut never fights your natural growth direction. During an editorial consultation at Veloura, we study crown whorls, hairline density, and how your hair settles once dry.\n\nInstead of relying on heavy styling wax to force a shape on day one, internal point-cutting and directional layering allow the silhouette to soften gracefully over four to six weeks.\n\n### Three habits between studio visits\n\n1. **Rinse with lukewarm water** rather than scorching heat to preserve scalp barrier lipids.\n2. **Emulsify matte clay in dry palms** before touching the crown—start at the back and finish at the fringe.\n3. **Schedule a neckline tidy** at the three-week mark if you wear a tapered silhouette.`,
      coverImageUrl: "/images/brand-craft.jpg",
      categorySlug: "haircare-craft",
      authorName: "Arjun Mehta",
      readingTimeMinutes: 4,
      seoTitle: "Why How a Haircut Grows Out Matters | Veloura Journal",
      seoDescription:
        "Learn how internal weight distribution and dry detailing create haircuts that hold their shape weeks after your visit.",
    },
    {
      slug: "the-quiet-ritual-of-hot-towel-beard-care",
      title: "The Quiet Ritual of Hot-Towel Beard Architecture",
      excerpt:
        "Why steam, gentle exfoliation, and cold-pressed cedarwood oil transform coarse facial hair and soothe sensitive skin underneath.",
      content: `Sharp cheek lines mean very little if the skin beneath your beard feels tight or congested. Moisture retention starts before a blade ever touches the face.\n\nA warm eucalyptus compress softens coarse keratin fibres by up to thirty percent, letting our barbers graduate volume cleanly with scissors before defining the perimeter with a single-edge blade.\n\n### Daily care at home\n\nApply two drops of lightweight botanical beard oil onto slightly damp skin immediately after showering, then brush downward with a boar-bristle brush to distribute natural sebum evenly.`,
      coverImageUrl: "/images/service-beard.jpg",
      categorySlug: "beard-skin",
      authorName: "Marcus Desai",
      readingTimeMinutes: 3,
      seoTitle: "Hot-Towel Beard Care & Architecture | Veloura Journal",
      seoDescription:
        "Explore the mechanics behind hot-towel beard sculpting and daily skin-first maintenance.",
    },
    {
      slug: "preserving-dimensional-gloss-between-sessions",
      title: "Preserving Luminous Colour & Bond Integrity",
      excerpt:
        "How ammonia-free tonal glazes and peptide-rich hydration keep dimensional colour rich, glossy, and resilient.",
      content: `Dimensional colour thrives on light reflection. When the hair cuticle lies flat and hydrated, warm copper and espresso ribbons catch ambient light effortlessly.\n\nBetween studio glossing sessions, avoid sulfates that strip tonal pigments prematurely and protect lengths from high thermal tools with a lightweight heat shield below 180°C.`,
      coverImageUrl: "/images/service-color.jpg",
      categorySlug: "studio-rituals",
      authorName: "Elena Kapoor",
      readingTimeMinutes: 3,
      seoTitle: "Preserving Dimensional Colour & Gloss | Veloura Journal",
      seoDescription:
        "Practical rituals to preserve salon glossing and bond integrity between colour visits.",
    },
  ];

  for (const art of articlesData) {
    await prisma.blogPost.upsert({
      where: { slug: art.slug },
      update: {
        title: art.title,
        excerpt: art.excerpt,
        content: art.content,
        coverImageUrl: art.coverImageUrl,
        categoryId: jCatMap.get(art.categorySlug)!,
        authorName: art.authorName,
        status: ArticleStatus.PUBLISHED,
        publishedAt: new Date("2026-11-15T10:00:00Z"),
        readingTimeMinutes: art.readingTimeMinutes,
        seoTitle: art.seoTitle,
        seoDescription: art.seoDescription,
      },
      create: {
        slug: art.slug,
        title: art.title,
        excerpt: art.excerpt,
        content: art.content,
        coverImageUrl: art.coverImageUrl,
        categoryId: jCatMap.get(art.categorySlug)!,
        authorName: art.authorName,
        status: ArticleStatus.PUBLISHED,
        publishedAt: new Date("2026-11-15T10:00:00Z"),
        readingTimeMinutes: art.readingTimeMinutes,
        seoTitle: art.seoTitle,
        seoDescription: art.seoDescription,
      },
    });
  }

  // Note: Testimonials are intentionally NOT fabricated in seed data.
  // Genuine client reviews can be added and approved in /admin/reviews.

  console.log("Seed completed successfully.");
  console.log(`Demo Admin Login -> Email: ${adminEmail} | Password: ${adminPassword}`);
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

