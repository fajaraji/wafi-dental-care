import { NextRequest, NextResponse } from "next/server";
import { availableSlots } from "@/lib/availability";
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const slots = await availableSlots(
    Number(q.get("doctor")),
    Number(q.get("service")),
    q.get("date") || "",
  );
  return NextResponse.json(
    { slots },
    { headers: { "Cache-Control": "no-store" } },
  );
}
