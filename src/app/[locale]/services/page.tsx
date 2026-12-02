import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ServicesGrid } from "./components/ServicesGrid";
import { PageHero } from "@/components/layout/PageHero";
import { getServicesFromDb, getServiceCategoriesFromDb } from "@/lib/db/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("services");
  return { title: t("title"), description: t("subtitle") };
}

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const t = await getTranslations("services");
  const services = await getServicesFromDb();
  const categories = await getServiceCategoriesFromDb();

  const { category: selectedCategory } = await searchParams;

  return (
    <div className="min-h-screen">
      <PageHero
        title={t("title")}
        subtitle={t("subtitle")}
        centered
      />
      <ServicesGrid services={services} categories={categories} initialCategory={categories.find((category) => category === selectedCategory)} />
    </div>
  );
}
