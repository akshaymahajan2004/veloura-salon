# Production Deployment Checklist

1. **Database**: Provision managed PostgreSQL (Neon or Supabase) and set `DATABASE_URL` in Vercel environment variables. Run `pnpm db:deploy`.
2. **Admin Account**: Create an owner account in `AdminUser` with a strong unique password (do NOT rely on the local dev seed credentials).
3. **Secrets**: Set a strong 32+ character `AUTH_SECRET` and `CRON_SECRET`.
4. **Domain & SEO**: Set `NEXT_PUBLIC_SITE_URL` to your canonical `https://` domain so `sitemap.xml`, `robots.txt`, Open Graph metadata, and booking email links resolve correctly.
5. **Email (Resend)**: Verify your sending domain in Resend and configure `RESEND_API_KEY`, `EMAIL_FROM`, and `SALON_NOTIFICATION_EMAIL`.
6. **Media Storage (Cloudinary)**: Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` before deploying to serverless hosting (Vercel filesystems are ephemeral).
7. **Payments (Optional Razorpay)**: Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and point Razorpay webhooks to `https://<domain>/api/webhooks/razorpay` with `RAZORPAY_WEBHOOK_SECRET`.
8. **Reminders Cron**: Configure a scheduled POST request every 15–30 minutes to `/api/cron/reminders` with `Authorization: Bearer $CRON_SECRET`.
