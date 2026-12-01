import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { patients, bookings } from "@/lib/db/schema";
import { getServiceByIdFromDb } from "@/lib/db/queries";
import { availableSlots } from "@/lib/availability";
import { generateSnapToken } from "@/lib/midtrans";

const input = z.object({
  requestId: z.string().uuid(),
  serviceId: z.number().int().positive(),
  doctorId: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().regex(/^\d{2}:\d{2}$/),
  locale: z.enum(["id", "en"]).default("id"),
  patientName: z.string().trim().min(2).max(100),
  patientPhone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()-]{7,24}$/),
  patientEmail: z
    .union([z.string().email().max(200), z.literal("")])
    .optional(),
  notes: z.string().max(1000).optional(),
});
const error = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status });
export async function POST(req: NextRequest) {
  const valid = input.safeParse(await req.json().catch(() => null));
  if (!valid.success) return error("Periksa kembali data reservasi.", 400);
  const b = valid.data,
    db = getDb(),
    orderId = "WDC-" + b.requestId;
  const receipt = "/" + b.locale + "/booking/success?order_id=" + orderId;
  const lookup = async () =>
    (
      await db
        .select()
        .from(bookings)
        .where(eq(bookings.bookingCode, orderId))
        .limit(1)
    )[0];
  const previous = await lookup();
  if (previous)
    return NextResponse.json({
      order_id: orderId,
      redirect_url:
        previous.status === "pending" && previous.checkoutUrl
          ? previous.checkoutUrl
          : receipt,
    });
  const [service, slots] = await Promise.all([
    getServiceByIdFromDb(b.serviceId),
    availableSlots(b.doctorId, b.serviceId, b.date),
  ]);
  if (
    !service?.isActive ||
    !slots.some((s) => s.time === b.timeSlot && s.available)
  )
    return error("Jadwal tidak tersedia. Pilih sesi lain.", 409);
  const demo = !process.env.MIDTRANS_SERVER_KEY;
  try {
    await db.batch([
      db
        .insert(patients)
        .values({
          name: b.patientName,
          email: b.patientEmail || null,
          phone: b.patientPhone,
        })
        .onConflictDoNothing(),
      db
        .insert(bookings)
        .values({
          bookingCode: orderId,
          patientId: sql`(select id from patients where phone=${b.patientPhone})`,
          doctorId: b.doctorId,
          serviceId: b.serviceId,
          bookingDate: b.date,
          timeSlot: b.timeSlot,
          durationMinutes: service.duration,
          status: demo ? "confirmed" : "pending",
          paymentStatus: demo ? "demo" : "pending",
          midtransOrderId: demo ? null : orderId,
          totalAmount: service.price,
          notes: b.notes || null,
        }),
    ]);
  } catch (err) {
    const existing = await lookup();
    if (existing)
      return NextResponse.json({
        order_id: orderId,
        redirect_url: existing.checkoutUrl || receipt,
      });
    if (
      String(err).includes("slot occupied") ||
      String((err as Error).cause).includes("slot occupied")
    )
      return error("Jadwal sudah dipesan. Pilih waktu lain.", 409);
    return error("Reservasi belum tersimpan.", 503);
  }
  if (demo)
    return NextResponse.json({ order_id: orderId, redirect_url: receipt });
  try {
    const snap = await generateSnapToken({
      transaction_details: { order_id: orderId, gross_amount: service.price },
      customer_details: {
        first_name: b.patientName,
        email: b.patientEmail || undefined,
        phone: b.patientPhone,
      },
      item_details: [
        {
          id: "SVC-" + b.serviceId,
          price: service.price,
          quantity: 1,
          name: (b.locale === "id" ? service.titleId : service.titleEn).slice(
            0,
            50,
          ),
        },
      ],
      callbacks: {
        finish: req.nextUrl.origin + receipt,
        pending: req.nextUrl.origin + receipt,
        error: req.nextUrl.origin + receipt,
      },
    });
    await db
      .update(bookings)
      .set({ checkoutUrl: snap.redirect_url })
      .where(eq(bookings.bookingCode, orderId));
    return NextResponse.json({
      order_id: orderId,
      redirect_url: snap.redirect_url,
    });
  } catch {
    await db
      .update(bookings)
      .set({ status: "cancelled", paymentStatus: "error" })
      .where(
        and(eq(bookings.bookingCode, orderId), eq(bookings.status, "pending")),
      );
    return error(
      "Layanan pembayaran belum tersedia. Silakan pilih sesi lagi.",
      503,
    );
  }
}
