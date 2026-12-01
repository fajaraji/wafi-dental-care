"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {useState,useEffect} from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "motion/react";

export default function BookingSuccessPage() {
  const locale = useLocale();
  const t = useTranslations("booking");
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id") || "";
  const [status,setStatus]=useState("loading");
  useEffect(()=>{
    let active=true;
    async function check() {
      try {
        const response = await fetch("/api/booking/status?id=" + encodeURIComponent(orderId));
        const booking = await response.json();
        const state = ["cancelled", "payment_review"].includes(booking.status) ? booking.status : booking.paymentStatus;
        if (active) setStatus(response.ok ? state : "unknown");
      } catch {
        if (active) setStatus("unknown");
      }
    }
    check();
    const timer = setInterval(check, 12000);
    return () => { active = false; clearInterval(timer); };
  },[orderId]);
  const id=locale==="id";
  const statusLabels: Record<string, string> = {
    demo: id ? "Reservasi demo tersimpan" : "Demo booking saved",
    settlement: t("bookingConfirmed"),
    pending: t("awaitingPayment"),
    cancelled: id ? "Reservasi dibatalkan" : "Booking cancelled",
    payment_review: id ? "Pembayaran sedang ditinjau" : "Payment under review",
    loading: id ? "Memeriksa reservasi…" : "Checking booking…",
  };
  const label = statusLabels[status] ?? (id ? "Reservasi belum terkonfirmasi" : "Booking is unconfirmed");

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-brand-900 pt-32 pb-12">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-medium text-white sm:text-5xl">
            {id?"Status reservasi":"Booking status"}
          </h1>
          <p className="mt-3 text-lg text-white/70">{id?"Status terbaru dari sistem reservasi.":"Current status from the booking system."}</p>
        </div>
      </div>

      <section className="py-16">
        <div className="mx-auto max-w-lg px-4 sm:px-6 lg:px-8 text-center">
          {["settlement","demo"].includes(status) && <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
            className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-green-100"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-14 w-14 text-green-500"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <motion.path
                d="M5 13l4 4L19 7"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.5, duration: 0.5 }}
              />
            </svg>
          </motion.div>}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <h2 className="text-2xl font-extrabold text-text-primary font-display mb-3">
              {label}
            </h2>
            <p className="text-text-secondary mb-8">{status==="demo"?(id?"Simulasi selesai. Tidak ada tagihan atau kunjungan klinik.":"The simulation is complete. No charge or clinic appointment was created."):status==="settlement"?t("bookingConfirmedDesc"):""}</p>

            <div className="rounded-2xl bg-surface-light p-6 mb-8">
              <div className="text-sm text-text-muted mb-1">{t("orderId")}</div>
              <p className="text-lg font-bold text-brand-600 font-mono tracking-wide">
                {orderId}
              </p>
              {status === "pending" && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-700">
                  <span className="h-2 w-2 rounded-full bg-yellow-500 animate-pulse" />
                  {t("awaitingPayment")}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href={`/${locale}`}
                className="rounded-full bg-ink px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-700"
              >
                {t("backToHome")}
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
