// Node 22.18+ strips the seed fixture's TypeScript annotations.
import {
  servicesSeed,
  doctorsSeed,
  testimonialsSeed,
  blogSeed,
} from "../src/lib/data/seed.ts";
import { writeFileSync } from "node:fs";
const rows = [];
const literal = (v) =>
  v == null
    ? "NULL"
    : typeof v === "boolean"
      ? String(Number(v))
      : typeof v === "number"
        ? String(v)
        : "'" + String(v).replaceAll("'", "''") + "'";
const snake = (s) => s.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
function add(table, data) {
  const fields = Object.entries(data);
  rows.push(
    "INSERT OR IGNORE INTO " +
      table +
      " (" +
      fields.map(([k]) => snake(k)).join(",") +
      ") VALUES (" +
      fields.map(([, v]) => literal(v)).join(",") +
      ");",
  );
}
for (const x of servicesSeed) add("services", x);
let scheduleId = 0;
for (const d of doctorsSeed) {
  add("doctors", {
    id: d.id,
    name: d.name,
    title: "drg.",
    specialtyId: d.titleId,
    specialtyEn: d.titleEn,
    bioId: d.bioId,
    bioEn: d.bioEn,
    photo: d.photo,
    isActive: d.isActive,
  });
  for (const s of d.schedules)
    add("doctor_schedules", {
      id: ++scheduleId,
      doctorId: d.id,
      dayOfWeek: s.dayOfWeek,
      startTime: s.startTime,
      endTime: s.endTime,
      isActive: true,
    });
}
for (const [i, t] of testimonialsSeed.entries())
  add("testimonials", {
    id: i + 1,
    patientName: t.patientName,
    rating: t.rating,
    contentId: t.contentId,
    contentEn: t.contentEn,
    isActive: t.isActive,
  });
for (const b of blogSeed)
  add("blog_posts", {
    id: b.id,
    titleId: b.titleId,
    titleEn: b.titleEn,
    contentId: b.contentId,
    contentEn: b.contentEn,
    excerptId: b.excerptId,
    excerptEn: b.excerptEn,
    slug: b.slug,
    image: b.image,
    categoryId: b.categoryId,
    categoryEn: b.categoryEn,
    author: b.author,
    publishedAt: Math.floor(Date.parse(b.publishedAt) / 1000),
    isPublished: b.isPublished,
  });
writeFileSync(
  new URL("../migrations/0002_demo_catalog.sql", import.meta.url),
  rows.join("\n") + "\n",
);
