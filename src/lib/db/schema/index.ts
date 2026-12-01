import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ─── Patients ───────────────────────────────────────────────
export const patients = sqliteTable("patients", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone").notNull(),
  dob: text("dob"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`,
  ),
});

// ─── Doctors ────────────────────────────────────────────────
export const doctors = sqliteTable("doctors", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  title: text("title").default("drg."),
  specialtyId: text("specialty_id").notNull(),
  specialtyEn: text("specialty_en").notNull(),
  photo: text("photo"),
  bioId: text("bio_id"),
  bioEn: text("bio_en"),
  isActive: integer("is_active", { mode: "boolean" }).default(true),
});

// ─── Doctor Schedules ───────────────────────────────────────
export const doctorSchedules = sqliteTable("doctor_schedules", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  doctorId: integer("doctor_id")
    .references(() => doctors.id)
    .notNull(),
  dayOfWeek: integer("day_of_week").notNull(), // 0=Sunday, 6=Saturday
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).default(true),
});

// ─── Services ───────────────────────────────────────────────
export const services = sqliteTable("services", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  titleId: text("title_id").notNull(),
  titleEn: text("title_en").notNull(),
  descId: text("desc_id"),
  descEn: text("desc_en"),
  price: integer("price").notNull(),
  duration: integer("duration").notNull(), // minutes
  category: text("category").notNull(),
  slug: text("slug").notNull().unique(),
  isActive: integer("is_active", { mode: "boolean" }).default(true),
});

// ─── Bookings ───────────────────────────────────────────────
export const bookings = sqliteTable("bookings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  bookingCode: text("booking_code").notNull().unique(),
  patientId: integer("patient_id").references(() => patients.id),
  doctorId: integer("doctor_id").references(() => doctors.id),
  serviceId: integer("service_id").references(() => services.id),
  bookingDate: text("booking_date").notNull(),
  timeSlot: text("time_slot").notNull(),
  status: text("status").default("pending"),
  // pending | confirmed | in_progress | completed | cancelled
  paymentStatus: text("payment_status").default("pending"),
  // pending | settlement | expire | deny | cancel
  midtransOrderId: text("midtrans_order_id"),
  totalAmount: integer("total_amount").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(30),
  checkoutUrl: text("checkout_url"),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`,
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`,
  ),
});

// ─── Testimonials ───────────────────────────────────────────
export const testimonials = sqliteTable("testimonials", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientName: text("patient_name").notNull(),
  rating: integer("rating").notNull().default(5),
  contentId: text("content_id").notNull(),
  contentEn: text("content_en"),
  photo: text("photo"),
  isActive: integer("is_active", { mode: "boolean" }).default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`,
  ),
});

// ─── Blog Posts ─────────────────────────────────────────────
export const blogPosts = sqliteTable("blog_posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  titleId: text("title_id").notNull(),
  titleEn: text("title_en").notNull(),
  contentId: text("content_id").notNull(),
  contentEn: text("content_en"),
  excerptId: text("excerpt_id"),
  excerptEn: text("excerpt_en"),
  slug: text("slug").notNull().unique(),
  image: text("image"),
  categoryId: text("category_id"),
  categoryEn: text("category_en"),
  isPublished: integer("is_published", { mode: "boolean" }).default(false),
  publishedAt: integer("published_at", { mode: "timestamp" }),
  author: text("author"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`,
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`,
  ),
});

// ─── Contact Messages ───────────────────────────────────────
export const contactMessages = sqliteTable("contact_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  message: text("message").notNull(),
  isRead: integer("is_read", { mode: "boolean" }).default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`,
  ),
});

// ─── Admin Users ────────────────────────────────────────────
export const adminUsers = sqliteTable("admin_users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role").default("admin"),
  isActive: integer("is_active", { mode: "boolean" }).default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`,
  ),
});

// ─── Login Rate Limiting ────────────────────────────────────
export const loginAttempts = sqliteTable("login_attempts", {
  email: text("email").primaryKey(),
  count: integer("count").notNull().default(0),
  lockedUntil: integer("locked_until", { mode: "timestamp" }),
});
