import { count, desc, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { bookings, patients } from "@/lib/db/schema";

export default async function AdminDashboardPage() {
  const today = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Jakarta", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date());
  const db = getDb();
  const [[totals], [patientCount], recent] = await Promise.all([
    db.select({
      today: sql<number>`count(case when ${bookings.bookingDate} = ${today} then 1 end)`,
      pending: sql<number>`count(case when ${bookings.status} = 'pending' then 1 end)`,
      paidThisMonth: sql<number>`coalesce(sum(case when ${bookings.paymentStatus} = 'settlement' and substr(${bookings.bookingDate},1,7) = ${today.slice(0,7)} then ${bookings.totalAmount} else 0 end),0)`,
    }).from(bookings),
    db.select({total: count()}).from(patients),
    db.select().from(bookings).orderBy(desc(bookings.createdAt),desc(bookings.id)).limit(10),
  ]);

  const stats = [
    {
      label: "Booking Hari Ini",
      value: totals.today,
      icon: "📅",
      color: "from-brand-600 to-accent-500",
    },
    {
      label: "Nilai reservasi lunas bulan ini",
      value: `Rp ${totals.paidThisMonth.toLocaleString("id-ID")}`,
      icon: "💰",
      color: "from-green-500 to-emerald-600",
    },
    {
      label: "Total Pasien",
      value: patientCount.total,
      icon: "👥",
      color: "from-blue-500 to-indigo-600",
    },
    {
      label: "Booking Pending",
      value: totals.pending,
      icon: "⏳",
      color: "from-yellow-500 to-orange-600",
    },
  ];

  return (
    <div>
      <h2 className="text-xl font-extrabold text-text-primary font-display mb-6">
        Ringkasan klinik
      </h2>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl">{stat.icon}</span>
              <span className="text-3xl font-extrabold text-text-primary">
                {stat.value}
              </span>
            </div>
            <p className="mt-3 text-sm font-semibold text-text-muted">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Bookings */}
      <div className="mt-8">
        <h3 className="text-lg font-extrabold text-text-primary font-display mb-4">
          Booking Terbaru
        </h3>
        <div className="rounded-2xl bg-white border border-gray-100 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-left">
                <th className="px-6 py-3 font-semibold text-text-muted">Kode</th>
                <th className="px-6 py-3 font-semibold text-text-muted">Tanggal</th>
                <th className="px-6 py-3 font-semibold text-text-muted">Jumlah</th>
                <th className="px-6 py-3 font-semibold text-text-muted">Status</th>
                <th className="px-6 py-3 font-semibold text-text-muted">Pembayaran</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((b) => (
                <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono text-xs font-bold text-brand-600">
                    {b.bookingCode}
                  </td>
                  <td className="px-6 py-3 text-text-secondary">
                    {b.bookingDate} {b.timeSlot}
                  </td>
                  <td className="px-6 py-3 font-semibold text-text-primary">
                    Rp {b.totalAmount.toLocaleString("id-ID")}
                  </td>
                  <td className="px-6 py-3">
                    <StatusBadge status={b.status || "pending"} />
                  </td>
                  <td className="px-6 py-3">
                    <PaymentBadge status={b.paymentStatus || "pending"} />
                  </td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-text-muted">
                    Belum ada booking
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    confirmed: "bg-green-100 text-green-700",
    in_progress: "bg-blue-100 text-blue-700",
    completed: "bg-brand-100 text-brand-700",
    cancelled: "bg-red-100 text-red-700",
  };
  const labels: Record<string, string> = {
    pending: "Pending",
    confirmed: "Confirmed",
    in_progress: "In Progress",
    completed: "Completed",
    cancelled: "Cancelled",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${colors[status] || "bg-gray-100 text-gray-700"}`}
    >
      {labels[status] || status}
    </span>
  );
}

function PaymentBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    settlement: "bg-green-100 text-green-700",
    expire: "bg-gray-100 text-gray-600",
    deny: "bg-red-100 text-red-700",
    cancel: "bg-red-100 text-red-700",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${colors[status] || "bg-gray-100 text-gray-700"}`}
    >
      {status}
    </span>
  );
}
