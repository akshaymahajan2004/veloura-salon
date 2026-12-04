import { NextRequest, NextResponse } from "next/server";
import { addMinutes, isAfter } from "date-fns";
import { prisma } from "@/lib/db/prisma";
import { adminLoginSchema } from "@/lib/validation/schemas";
import { verifyPassword } from "@/lib/auth/password";
import { setAdminSessionCookie } from "@/lib/auth/session";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { recordAuditLog } from "@/lib/auth/audit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`admin-login:${ip}`, 12, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait before trying again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email and password are required." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.adminUser.findUnique({ where: { email } });

  if (!user || !user.isActive) {
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  const now = new Date();
  if (user.lockedUntil && isAfter(user.lockedUntil, now)) {
    return NextResponse.json(
      { error: "Account temporarily locked due to repeated failed attempts. Try again later." },
      { status: 423 }
    );
  }

  const valid = verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    const nextAttempts = user.failedLoginAttempts + 1;
    await prisma.adminUser.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: nextAttempts,
        lockedUntil: nextAttempts >= 5 ? addMinutes(now, 15) : null,
      },
    });
    await recordAuditLog({
      adminUserId: user.id,
      action: "ADMIN_LOGIN_FAILED",
      entityType: "AdminUser",
      entityId: user.id,
      ipAddress: ip,
    });
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  await prisma.adminUser.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: now,
    },
  });

  await setAdminSessionCookie({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  await recordAuditLog({
    adminUserId: user.id,
    action: "ADMIN_LOGIN_SUCCESS",
    entityType: "AdminUser",
    entityId: user.id,
    ipAddress: ip,
  });

  return NextResponse.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
}
