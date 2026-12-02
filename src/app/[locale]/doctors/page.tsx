import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DoctorsGrid } from "./components/DoctorsGrid";
import { PageHero } from "@/components/layout/PageHero";
import { getDoctorsFromDb } from "@/lib/db/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("doctors");
  return { title: t("title"), description: t("subtitle") };
}

export default async function DoctorsPage() {
  const t = await getTranslations("doctors");
  const doctors = await getDoctorsFromDb();

  return (
    <div className="min-h-screen">
      <PageHero
        title={t("title")}
        subtitle={t("subtitle")}
        centered
      />
      <DoctorsGrid doctors={doctors} />
    </div>
  );
}
