import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getDb } from "@/lib/db";
import { bookings } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

function verifySignature(body: any): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    console.error("MIDTRANS_SERVER_KEY is not set — rejecting webhook");
    return false;
  }

  const orderId = String(body.order_id ?? "");
  const statusCode = String(body.status_code ?? "");
  const grossAmount = String(body.gross_amount ?? "");

  const expected = crypto
    .createHash("sha512")
    .update(orderId + statusCode + grossAmount + serverKey)
    .digest("hex");

  const provided = body.signature_key;
  return (
    typeof provided === "string" &&
    /^[a-f0-9]{128}$/i.test(provided) &&
    crypto.timingSafeEqual(
      Buffer.from(provided.toLowerCase()),
      Buffer.from(expected),
    )
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!verifySignature(body)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const orderId = body.order_id;

    if (!orderId) {
      return NextResponse.json({ error: "Missing order_id" }, { status: 400 });
    }

    const [booking] = await getDb()
      .select()
      .from(bookings)
      .where(eq(bookings.midtransOrderId, orderId))
      .limit(1);
    if (!booking || Number(body.gross_amount) !== booking.totalAmount)
      return NextResponse.json(
        { error: "Unknown order or amount" },
        { status: 400 },
      );
    const host =
      process.env.MIDTRANS_IS_PRODUCTION === "true"
        ? "api.midtrans.com"
        : "api.sandbox.midtrans.com";
    const response = await fetch(
      "https://" + host + "/v2/" + encodeURIComponent(orderId) + "/status",
      {
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(process.env.MIDTRANS_SERVER_KEY + ":").toString(
              "base64",
            ),
        },
        cache: "no-store",
      },
    );
    if (!response.ok)
      return NextResponse.json(
        { error: "Inquiry unavailable" },
        { status: 503 },
      );
    const verified = await response.json();
    if (
      verified.order_id !== orderId ||
      Number(verified.gross_amount) !== booking.totalAmount ||
      verified.currency !== "IDR"
    )
      return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
    const transactionStatus = verified.transaction_status,
      fraudStatus = verified.fraud_status;
    let paymentStatus = "pending";
    let bookingStatus = "pending";

    if (transactionStatus === "capture" && fraudStatus === "accept") {
      paymentStatus = "settlement";
      bookingStatus = "confirmed";
    } else if (transactionStatus === "settlement") {
      paymentStatus = "settlement";
      bookingStatus = "confirmed";
    } else if (["cancel", "deny", "expire"].includes(transactionStatus)) {
      paymentStatus = transactionStatus;
      bookingStatus = "cancelled";
    } else if (
      transactionStatus === "refund" ||
      transactionStatus === "chargeback"
    ) {
      paymentStatus = transactionStatus;
      bookingStatus = "cancelled";
    } else {
      return NextResponse.json({ success: true });
    }
    if (
      booking.paymentStatus === paymentStatus ||
      ["refund", "chargeback"].includes(booking.paymentStatus || "")
    )
      return NextResponse.json({ success: true });
    if (
      booking.paymentStatus === "settlement" &&
      !["refund", "chargeback"].includes(paymentStatus)
    )
      return NextResponse.json({ success: true });
    if (
      paymentStatus === "settlement" &&
      (booking.status === "cancelled" ||
        (booking.createdAt &&
          booking.createdAt.getTime() + 15 * 60000 < Date.now()))
    )
      bookingStatus = "payment_review";
    await getDb()
      .update(bookings)
      .set({
        paymentStatus,
        status: bookingStatus,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(bookings.midtransOrderId, orderId),
          eq(bookings.paymentStatus, booking.paymentStatus || "pending"),
        ),
      );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Midtrans webhook error:", err);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}
