# Wafi Dental Care

[Indonesian website](https://wafi-dental-care.fajaraji2515.workers.dev/id) · [English website](https://wafi-dental-care.fajaraji2515.workers.dev/en) · [Appointment demo](https://wafi-dental-care.fajaraji2515.workers.dev/id/booking)

Wafi Dental Care’s bilingual site lists services and doctor schedules in Indonesian and English. The hosted appointment flow is a demo and charges nothing. A separate deployment with merchant credentials can use Midtrans Snap.

## Explore the implementation

A patient selects a service and an available slot. The booking and payment routes connect that choice to the clinic's records. Start with these files to trace the flow.

- [Booking choices](src/app/api/booking/options/route.ts)
- [Appointment creation and payment token](src/app/api/midtrans/token/route.ts)
- [Payment notifications](src/app/api/midtrans/webhook/route.ts)

## Features

- The public site includes the service catalog, doctor schedules, articles, reviews, and clinic contact details.
- Indonesian and English routes (`/id` and `/en`) powered by `next-intl`.
- To try the booking demo, choose a service, doctor, and schedule, then enter fictional details and review the booking.
- **Payments.** A separately configured Midtrans merchant enables checkout and signed webhook verification.
- **Admin dashboard**. manage bookings, patients, doctors & schedules, services, blog posts, testimonials, contact messages, and revenue reports (with CSV export).
- **Auth**. NextAuth.js credentials authentication for admin access.
- **SEO**. sitemap, robots, manifest, Open Graph, and Schema.org `Dentist` structured data.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Database | Cloudflare D1 (SQLite) |
| ORM | Drizzle ORM |
| Auth | NextAuth.js v5 (Auth.js) |
| Payments | Midtrans Snap |
| i18n | next-intl |
| Animation | Motion |
| Deployment | Cloudflare Workers through OpenNext |
| Media | Dedicated Cloudflare R2 bucket |

## Development

Install Node 22.18 or newer, install dependencies with `npm ci`, then initialize the local database and preview the app.

```sh
npx wrangler d1 migrations apply wafi-dental-care-db --local
npm run dev
```

The original fixtures seed 17 services, 5 doctors, 29 weekly schedules, 8 sample reviews, and 4 sample articles. The site labels unchanged sample reviews and articles. Public copy for the original catalog and articles is maintained separately from CMS records. Editor changes take precedence. The hosted portfolio uses fictional appointment data. Without a Midtrans server key, the form records an explicitly labeled demo appointment and collects no payment. Demo appointments are excluded from revenue reports. If a sandbox or production merchant is configured separately, Snap checkout and verified webhook processing use that merchant.

Set a strong `AUTH_SECRET` for Auth.js. To provision or rotate an administrator, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the operator's environment and run `node scripts/set-admin.mjs --remote`. Omit `--remote` for local testing. The admin dashboard at `/admin/login` requires an explicitly provisioned account.

## Project Structure

```
src/
├── app/
│   ├── [locale]/            # i18n public pages (id / en)
│   ├── admin/               # Admin dashboard (login + CRUD)
│   └── api/                 # API routes (midtrans, admin, contact, auth)
├── components/
│   ├── home/                # Homepage sections
│   ├── layout/              # Header, Footer, PageHero
│   └── AdminLayoutClient.tsx
├── lib/
│   ├── db/                  # Drizzle schema, queries, seed
│   ├── auth/                # NextAuth config
│   ├── midtrans.ts          # Midtrans Snap client
│   └── utils/helpers.ts     # Shared helpers
└── i18n/
    ├── routing.ts
    ├── request.ts
    └── messages/            # id.json, en.json
```

## Database Schema

- `patients`. patient records
- `doctors` + `doctor_schedules`. doctors and their weekly schedules
- `services`. dental services with bilingual title/description, price, duration
- `bookings`. appointment bookings with payment status
- `testimonials`. patient testimonials
- `blog_posts`. blog articles
- `contact_messages`. messages from the contact form
- `admin_users`. admin accounts

## Deployment

The Worker binds only `wafi-dental-care-db` and `wafi-dental-care-media`. Mirror files below `public/images/` to R2 under the matching `images/` key. The Worker serves these images through the same origin. Fonts are self-hosted with their licenses.

```sh
npx wrangler d1 migrations apply wafi-dental-care-db --remote
npx opennextjs-cloudflare build
npx wrangler deploy
npx wrangler secret put AUTH_SECRET
```

For a separately configured Midtrans sandbox, set the `MIDTRANS_SERVER_KEY` Worker secret and configure the notification URL as `/api/midtrans/webhook` on the deployed origin. Provider inquiries cross-check order identity, currency and price. Database triggers reject overlapping appointments for each doctor's service duration.

## License

Private project.
