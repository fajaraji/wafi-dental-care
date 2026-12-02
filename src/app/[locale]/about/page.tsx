import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AboutContent } from "./components/AboutContent";
import { PageHero } from "@/components/layout/PageHero";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("about");
  return { title: t("title"), description: t("subtitle") };
}

export default async function AboutPage() {
  const t = await getTranslations("about");

  return (
    <div className="min-h-screen">
      <PageHero
        eyebrow="#OnPointDentist"
        title={t("title")}
        subtitle={t("subtitle")}
        centered
      />
      <AboutContent />
    </div>
  );
}
