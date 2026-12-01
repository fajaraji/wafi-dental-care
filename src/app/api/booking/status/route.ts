import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { bookings } from "@/lib/db/schema";
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("id") || "";
  if (!/^WDC-[a-zA-Z0-9-]{5,48}$/.test(code))
    return NextResponse.json({ error: "Unknown booking" }, { status: 404 });
  const [b] = await getDb()
    .select({ status: bookings.status, paymentStatus: bookings.paymentStatus })
    .from(bookings)
    .where(eq(bookings.bookingCode, code))
    .limit(1);
  return NextResponse.json(b || { error: "Unknown booking" }, {
    status: b ? 200 : 404,
    headers: { "Cache-Control": "no-store" },
  });
}
