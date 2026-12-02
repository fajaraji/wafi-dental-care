import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { TestimonialsList } from "./components/TestimonialsList";
import { PageHero } from "@/components/layout/PageHero";
import { getTestimonialsFromDb } from "@/lib/db/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("testimonials");
  return { title: t("title"), description: t("subtitle") };
}

export default async function TestimonialsPage() {
  const t = await getTranslations("testimonials");
  const testimonials = await getTestimonialsFromDb();

  return (
    <div className="min-h-screen">
      <PageHero
        title={t("title")}
        subtitle={t("subtitle")}
        centered
      />
      <TestimonialsList testimonials={testimonials} />
    </div>
  );
}
