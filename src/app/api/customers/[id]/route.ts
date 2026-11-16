import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/phone";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || !session.user.salonId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        loyaltyAccount: {
          include: {
            transactions: { orderBy: { createdAt: "desc" }, take: 10 },
          },
        },
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        bookings: {
          include: {
            branch: { select: { id: true, name: true } },
            staff: { select: { id: true, name: true, photo: true } },
            services: { include: { service: { select: { id: true, name: true } } } },
            invoice: { select: { id: true, invoiceNumber: true } },
          },
          orderBy: { bookingDate: "desc" },
          take: 20,
        },
      },
    });

    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    // Tenant isolation
    if (customer.salonId !== session.user.salonId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    return NextResponse.json({ customer });
  } catch (error) {
    console.error("Customer detail error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || !session.user.salonId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    if (customer.salonId !== session.user.salonId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    let phone = customer.phone;
    if (typeof body.phone === "string" && body.phone.trim()) {
      const raw = body.phone.trim();
      if (raw.length < 7 || raw.length > 15) {
        return NextResponse.json({ error: "Valid phone number is required" }, { status: 400 });
      }
      phone = normalizePhone(raw) || raw;
      if (phone !== customer.phone) {
        const dup = await prisma.customer.findFirst({
          where: { salonId: customer.salonId, phone, NOT: { id } },
        });
        if (dup) {
          return NextResponse.json({ error: "Another customer already uses this phone number" }, { status: 409 });
        }
      }
    }

    const updated = await prisma.customer.update({
      where: { id },
      data: {
        phone,
        name: body.name || customer.name,
        email: body.email !== undefined ? body.email : customer.email,
        gender: body.gender !== undefined ? body.gender : customer.gender,
        notes: body.notes !== undefined ? body.notes : customer.notes,
      },
    });

    return NextResponse.json({ customer: updated });
  } catch (error) {
    console.error("Customer update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || !session.user.salonId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: { _count: { select: { bookings: true, sales: true, reviews: true } } },
    });
    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    if (customer.salonId !== session.user.salonId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    if (customer._count.bookings > 0 || customer._count.sales > 0 || customer._count.reviews > 0) {
      return NextResponse.json(
        { error: "Cannot delete a customer with booking, sale or review history." },
        { status: 409 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const account = await tx.loyaltyAccount.findUnique({ where: { customerId: id } });
      if (account) {
        await tx.loyaltyTransaction.deleteMany({ where: { accountId: account.id } });
        await tx.loyaltyAccount.delete({ where: { id: account.id } });
      }
      await tx.customer.delete({ where: { id } });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Customer delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
