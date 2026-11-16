import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_SPEND_PER_POINT = 100;

export async function GET() {
  const session = await auth();
  if (!session || !session.user.salonId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const salon = await prisma.salon.findUnique({
    where: { id: session.user.salonId },
    select: { settings: true },
  });
  const s = (salon?.settings ?? {}) as Record<string, unknown>;
  const v = Number(s.loyaltySpendPerPoint);
  return NextResponse.json({ spendPerPoint: v > 0 ? v : DEFAULT_SPEND_PER_POINT });
}

export async function PUT(req: Request) {
  const session = await auth();
  if (!session || !session.user.salonId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const value = Number(body.spendPerPoint);
  if (!Number.isFinite(value) || value <= 0) {
    return NextResponse.json({ error: "Enter an amount greater than 0" }, { status: 400 });
  }
  const salon = await prisma.salon.findUnique({
    where: { id: session.user.salonId },
    select: { settings: true },
  });
  const current =
    salon?.settings && typeof salon.settings === "object" && !Array.isArray(salon.settings)
      ? (salon.settings as Record<string, unknown>)
      : {};
  await prisma.salon.update({
    where: { id: session.user.salonId },
    data: { settings: { ...current, loyaltySpendPerPoint: value } as any },
  });
  return NextResponse.json({ spendPerPoint: value });
}
