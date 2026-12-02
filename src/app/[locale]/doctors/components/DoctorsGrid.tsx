"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "motion/react";
import { dayNames } from "@/lib/utils/helpers";
import type { Doctor, DoctorSchedule } from "@/lib/db/queries";

type DoctorWithSchedules = Doctor & { schedules: DoctorSchedule[] };

export function DoctorsGrid({ doctors }: { doctors: DoctorWithSchedules[] }) {
  const locale = useLocale();
  const t = useTranslations("doctors");
  const ct = useTranslations("common");
  const isId = locale === "id";

  return (
    <section className="py-20 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12">
          {doctors.map((doctor, index) => (
            <motion.div
              key={doctor.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.6 }}
              className="group"
            >
              <div className="flex flex-col gap-6 sm:flex-row sm:items-stretch sm:gap-8">
                {/* Photo — stretches to match bio height */}
                <div className="relative h-40 w-32 flex-shrink-0 overflow-hidden rounded-2xl bg-surface-light sm:h-auto sm:w-40 sm:self-stretch lg:w-44">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <svg viewBox="0 0 80 80" className="h-20 w-20 text-brand-200">
                      <circle cx="40" cy="28" r="16" fill="currentColor" />
                      <ellipse cx="40" cy="70" rx="28" ry="18" fill="currentColor" />
                    </svg>
                  </div>
                  <img
                    src={doctor.photo ?? undefined}
                    alt={doctor.name}
                    className="absolute inset-0 h-full w-full object-cover object-top"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <div className="absolute inset-0 border border-brand-600/10" />
                </div>

                {/* Bio */}
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-2xl font-medium text-brand-800">
                    {doctor.name}
                  </h2>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-gold-600">
                    {isId ? doctor.specialtyId : doctor.specialtyEn}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-text-secondary">
                    {isId ? doctor.bioId : doctor.bioEn}
                  </p>

                  <Link
                    href={`/${locale}/booking`}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                  >
                    {t("bookWith", { name: doctor.name.split(",")[0] })}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 12h14m-6-6l6 6-6 6" />
                    </svg>
                  </Link>
                </div>
              </div>

              {/* Schedule — full width below */}
              <div className="mt-8 border border-brand-600/10 bg-paper p-5">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-gold-600 mb-3">
                  {t("schedule")}
                </h3>
                <ul className="grid gap-x-8 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-4">
                  {doctor.schedules.map((s, i) => (
                    <li key={i} className="flex items-center justify-between text-sm">
                      <span className="text-text-secondary font-medium">
                        {dayNames[isId ? "id" : "en"][s.dayOfWeek]}
                      </span>
                      <span className="text-brand-600 font-semibold tabular-nums">
                        {s.startTime}{isId ? " sampai " : " to "}{s.endTime}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Divider */}
              {index < doctors.length - 1 && (
                <div className="mt-12 border-b border-gray-100" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
