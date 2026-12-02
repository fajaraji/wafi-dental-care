import { getDb } from "./index";
import {
  blogPosts,
  services,
  doctors,
  doctorSchedules,
  testimonials,
} from "./schema";
import { eq, and, desc } from "drizzle-orm";
import { blogSeed, doctorsSeed, servicesSeed, testimonialsSeed } from "@/lib/data/seed";
import { demoBlogCopy } from "@/lib/data/demo-blog-copy";
import { demoServiceCopy } from "@/lib/data/demo-service-copy";

export type BlogPost = {
  id: number;
  titleId: string;
  titleEn: string;
  contentId: string;
  contentEn: string | null;
  excerptId: string | null;
  excerptEn: string | null;
  slug: string;
  image: string | null;
  categoryId: string | null;
  categoryEn: string | null;
  author: string | null;
  publishedAt: string | null;
  isPublished: boolean | null;
  isExample?: boolean;
};

function normalizeBlog(post: typeof blogPosts.$inferSelect): BlogPost {
  const fixture = blogSeed.find((item) => item.id === post.id && item.slug === post.slug);
  const comparable = (text: string | null) => text?.replaceAll("\r\n", "\n");
  const fields = ["titleId", "titleEn", "excerptId", "excerptEn", "contentId", "contentEn"] as const;
  const isExample = Boolean(fixture && fixture.author === post.author &&
    fields.every((field) => comparable(fixture[field]) === comparable(post[field])));
  const revision = isExample ? demoBlogCopy[String(post.id) as keyof typeof demoBlogCopy] : undefined;
  return {
    ...post,
    ...revision,
    isExample,
    publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
  };
}

export async function getPublishedBlogPosts(): Promise<BlogPost[]> {
  const rows = await getDb()
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.isPublished, true))
    .orderBy(desc(blogPosts.publishedAt));
  return rows.map(normalizeBlog);
}

export async function getBlogPostBySlugFromDb(slug: string): Promise<BlogPost | null> {
  const rows = await getDb()
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.isPublished, true)));
  const post = rows[0];
  return post ? normalizeBlog(post) : null;
}

export async function getBlogCategoriesFromDb(): Promise<string[]> {
  const posts = await getPublishedBlogPosts();
  return [...new Set(posts.map((p) => p.categoryId).filter(Boolean) as string[])];
}

// ─── Services ─────────────────────────────────────────────────

export type Service = typeof services.$inferSelect;

function normalizeService(service: Service): Service {
  const fixture = servicesSeed.find((item) => item.id === service.id && item.slug === service.slug);
  const revision = demoServiceCopy[service.id - 1];
  if (!revision || !fixture || fixture.descId !== service.descId || fixture.descEn !== service.descEn) {
    return service;
  }
  return { ...service, descId: revision[0], descEn: revision[1] };
}

export async function getServicesFromDb(): Promise<Service[]> {
  const rows = await getDb().select().from(services).where(eq(services.isActive, true)).orderBy(services.id);
  return rows.map(normalizeService);
}

export async function getServiceBySlugFromDb(slug: string): Promise<Service | null> {
  const rows = await getDb()
    .select()
    .from(services)
    .where(and(eq(services.slug, slug), eq(services.isActive, true)));
  return rows[0] ? normalizeService(rows[0]) : null;
}

export async function getServiceByIdFromDb(id: number): Promise<Service | null> {
  const rows = await getDb().select().from(services).where(eq(services.id, id));
  return rows[0] ? normalizeService(rows[0]) : null;
}

export async function getServiceCategoriesFromDb(): Promise<string[]> {
  const rows = await getServicesFromDb();
  return [...new Set(rows.map((s) => s.category))];
}

// ─── Doctors ─────────────────────────────────────────────────

export type Doctor = typeof doctors.$inferSelect;
export type DoctorSchedule = typeof doctorSchedules.$inferSelect;

function normalizeDoctor(doctor: Doctor): Doctor {
  const fixture = doctorsSeed.find((item) => item.id === doctor.id && item.name === doctor.name);
  if (!fixture || fixture.bioId !== doctor.bioId || fixture.bioEn !== doctor.bioEn) return doctor;
  return { ...doctor, bioId: "Lihat jam praktik yang tercantum untuk dokter ini.", bioEn: "See the listed practice hours for this dentist." };
}

export async function getDoctorsFromDb(): Promise<(Doctor & { schedules: DoctorSchedule[] })[]> {
  const docs = await getDb().select().from(doctors).where(eq(doctors.isActive, true)).orderBy(doctors.id);
  const scheds = await getDb().select().from(doctorSchedules).where(eq(doctorSchedules.isActive, true));
  return docs.map((d) => ({
    ...normalizeDoctor(d),
    schedules: scheds
      .filter((s) => s.doctorId === d.id)
      .map((s) => ({
        ...s,
        startTime: s.startTime.slice(0, 5),
        endTime: s.endTime.slice(0, 5),
      })),
  }));
}

export async function getDoctorByIdFromDb(id: number): Promise<(Doctor & { schedules: DoctorSchedule[] }) | null> {
  const rows = await getDb().select().from(doctors).where(and(eq(doctors.id, id), eq(doctors.isActive, true)));
  const d = rows[0];
  if (!d) return null;
  const scheds = await getDb()
    .select()
    .from(doctorSchedules)
    .where(and(eq(doctorSchedules.doctorId, id), eq(doctorSchedules.isActive, true)));
  return {
    ...normalizeDoctor(d),
    schedules: scheds.map((s) => ({
      ...s,
      startTime: s.startTime.slice(0, 5),
      endTime: s.endTime.slice(0, 5),
    })),
  };
}

// ─── Testimonials ────────────────────────────────────────────

export type Testimonial = typeof testimonials.$inferSelect & { isExample: boolean };

export async function getTestimonialsFromDb(): Promise<Testimonial[]> {
  const rows = await getDb()
    .select()
    .from(testimonials)
    .where(eq(testimonials.isActive, true))
    .orderBy(testimonials.id);
  return rows.map((row) => ({
    ...row,
    isExample: testimonialsSeed.some((item) => item.id === row.id &&
      item.patientName === row.patientName && item.contentId === row.contentId &&
      item.contentEn === row.contentEn && item.rating === row.rating),
  }));
}
