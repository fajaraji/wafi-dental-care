import { and, eq, inArray, lt } from "drizzle-orm";
import { getDb } from "./db";
import { bookings } from "./db/schema";
import { getDoctorByIdFromDb, getServiceByIdFromDb } from "./db/queries";

export async function availableSlots(
  doctorId: number,
  serviceId: number,
  date: string,
) {
  const clinicDay = (offset: number) =>
    new Date(Date.now() + (7 + 24 * offset) * 3600000)
      .toISOString()
      .slice(0, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    date < clinicDay(1) ||
    date > clinicDay(14)
  )
    return [];
  const [doctor, service] = await Promise.all([
    getDoctorByIdFromDb(doctorId),
    getServiceByIdFromDb(serviceId),
  ]);
  if (!doctor || !service?.isActive || service.duration <= 0) return [];
  const db = getDb();
  await db
    .update(bookings)
    .set({ status: "cancelled", paymentStatus: "expire" })
    .where(
      and(
        eq(bookings.status, "pending"),
        lt(bookings.createdAt, new Date(Date.now() - 15 * 60000)),
      ),
    );
  const held = await db
    .select({ time: bookings.timeSlot, duration: bookings.durationMinutes })
    .from(bookings)
    .where(
      and(
        eq(bookings.doctorId, doctorId),
        eq(bookings.bookingDate, date),
        inArray(bookings.status, [
          "pending",
          "confirmed",
          "in_progress",
          "completed",
        ]),
      ),
    );
  const minutes = (s: string) =>
    Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const weekday = new Date(date + "T12:00:00Z").getUTCDay();
  const options = new Map<string, boolean>();
  for (const shift of doctor.schedules.filter((s) => s.dayOfWeek === weekday)) {
    for (
      let t = minutes(shift.startTime);
      t + service.duration <= minutes(shift.endTime);
      t += 30
    ) {
      const time =
        String(Math.floor(t / 60)).padStart(2, "0") +
        ":" +
        String(t % 60).padStart(2, "0");
      options.set(
        time,
        !held.some(
          (b) =>
            minutes(b.time) < t + service.duration &&
            t < minutes(b.time) + b.duration,
        ),
      );
    }
  }
  return [...options].sort().map(([time, available]) => ({ time, available }));
}
