# Kartagena Afrudas — Project handoff

Continuity guide for whoever picks up the site. It records what has been built, the style rules, the commands, and the remaining work.

**Status:** complete locally, **not deployed**. There is no git repository in this folder yet, so nothing is committed or pushed.

---

## 1. What has been done

1. **Scaffold** — Next.js `16.4.6` (App Router), React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS v4 (`@import "tailwindcss"` + `@theme inline` in `src/app/globals.css`), PostCSS.
2. **Brand pipeline** — `logo/logo.png` (894×959, flat sage `#C8D2C0`) was analyzed, never modified. `scripts/prepare-assets.mjs` produces transparent/sage/monochrome lockups, isotypes, favicons, OG image, and `src/app/icon.png` / `src/app/apple-icon.png` in `public/assets/brand/`.
3. **Design system** — color tokens, type scale, spacing, radii, surfaces, button states, focus ring, and reduced-motion support in `src/app/globals.css`.
4. **Typography** — Fraunces (display), Plus Jakarta Sans (body), Courier Prime (craft notes) via `next/font/google` in `src/app/layout.tsx`.
5. **Six pages + 404** — `/`, `/linea-creacion`, `/linea-cuidado`, `/memoria-y-raiz`, `/nosotrxs`, `/contacto`, `src/app/not-found.tsx`. All statically prerendered.
6. **Shared components** — sticky header with accessible mobile drawer, footer, floating WhatsApp button, line cards, 3-step section, CTA band, filterable catalog, booking planner, contact form.
7. **Copy** — all Spanish text centralized in `src/lib/content.ts`, with the requested orthography corrections applied.
8. **WhatsApp** — every CTA goes through `src/lib/whatsapp.ts` to `https://wa.me/573003230109` with URL-encoded pre-filled messages.
9. **SEO** — metadata, Open Graph/Twitter, canonical URLs, `sitemap.ts`, `robots.ts`, generated icons.
10. **Contrast fixes** — both required fixes applied (see §4).
11. **Logo/icon fix** — the isotype crop originally cut the bottom third of the braided heart; it was re-cropped to the full 864×864 bounds, then given 60px transparent clear space and versioned to `v2` so the nav icon no longer looks clipped (see §6).
12. **Checkout** — cart → pending order in Postgres → Wompi Web Checkout redirect → signed webhook + server-side status reconciliation → seller WhatsApp notification. Inventory is reserved when the order is created and released if payment fails or an unattended order expires.
13. **Admin panel** — protected `/admin` (cookie session login). Roles: `ADMIN` and `MOD`. Admin/mod can manage products/stock and the new scheduling calendar; only admin can create MOD users.
14. **Scheduling (appointments)** — `/admin/calendar` shows current month with the current week highlighted, upcoming appointments, and an "Agendar cita" form. Fields: name, type (free text), description (optional), date/time, address (optional). Appointments are stored in Postgres (`Appointment`) linked to the creating user. Date must be today or future (client + server). ADMIN sees all appointments; MOD sees their own.
15. **QA** — production build passes; Lighthouse 1.00 in accessibility/best practices/SEO on the previously audited pages; automated mobile checks pass at 360×740 and 390×844.

---

## 2. Setup and everyday commands

```bash
npm install              # dependencies (lockfile present)
npm run prepare:assets   # regenerate ALL brand assets from logo/logo.png
npm run check:mobile     # automated responsive/UX check (see §8)
npm run typecheck        # TypeScript only
npm run db:generate      # Prisma client
```

Node 20+ is required.

### 2.1 Environments

There are two independent environment files plus committed templates:

| Environment | Template (committed) | Local file (ignored) | Wompi |
| --- | --- | --- | --- |
| Sandbox / local | `.env.sandbox.example` | `.env.sandbox` | `WOMPI_ENV=sandbox` |
| Production | `.env.prod.example` | `.env.prod` | `WOMPI_ENV=production` |

`WOMPI_CHECKOUT_URL` is the base Wompi checkout endpoint and defaults to `https://checkout.wompi.co/p/`; it is normally the same for both environments. The post-payment return URL is built separately from `NEXT_PUBLIC_SITE_URL` + `/checkout/result`.

Create the sandbox file and run the local flow:

```bash
cp .env.sandbox.example .env.sandbox
# fill in test Wompi keys, database URL, WhatsApp test credentials
npm run env:check:sandbox
npm run db:deploy:sandbox
npm run db:seed:sandbox
npm run dev:sandbox          # http://localhost:3000
```

Create the production file and build/serve production:

```bash
cp .env.prod.example .env.prod
# fill in production database, Wompi keys, WhatsApp credentials, domain
npm run env:check:prod
npm run db:deploy:prod
npm run db:seed:prod
npm run build:prod
npm run start:prod
```

Environment-aware scripts:

- `dev:sandbox`, `dev:prod`
- `build:sandbox`, `build:prod`
- `start:sandbox`, `start:prod`
- `db:migrate:sandbox`, `db:migrate:prod`
- `db:deploy:sandbox`, `db:deploy:prod`
- `db:seed:sandbox`, `db:seed:prod`
- `db:studio:sandbox`, `db:studio:prod`
- `env:check:sandbox`, `env:check:prod`

All of these call `scripts/run-env.mjs`, which loads `.env.sandbox` or `.env.prod` into the process before spawning the command. Shell/CI variables already present take precedence over the file. If the file is absent but the required variables are injected into the process (for example by a hosting provider), the wrapper continues with those values. For an arbitrary command, use `npm run env:run -- <sandbox|prod> <command>`.

`NEXT_PUBLIC_SITE_URL` is inlined at build time, so rebuild after changing the domain. On Vercel/Netlify, set the same variables in the dashboard and use `npm run build:prod` as the build command.

Node 20+ is required. If port 3000 is busy, `npm run dev:sandbox -- -p 3100`. Never commit `.env.sandbox` or `.env.prod`.

Checkout needs all values in the template: `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, the Wompi values (including `WOMPI_CHECKOUT_URL`), the WhatsApp values, `SELLER_WHATSAPP_NUMBERS`, and `CRON_SECRET`. Without `DATABASE_URL` the catalog still renders from the static inventory, but checkout returns a clear configuration error.

### 2.2 Docker and Compose

The `Dockerfile` has two runtime targets:

- `runner`: the Next.js standalone server, running as the non-root `nextjs` user.
- `migrator`: full dependencies plus Prisma; runs `prisma migrate deploy` and `prisma db seed` once.

`.dockerignore` excludes `.env`, `.env.*`, `.next`, `node_modules`, and generated files, so secrets are not copied into the image. `NEXT_PUBLIC_SITE_URL` is passed as a build arg because Next inlines it at build time.

Sandbox:

```bash
docker compose --env-file .env.sandbox up --build
```

Production:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

Services:

| Service | Purpose |
| --- | --- |
| `app` | Next.js production container on port 3000 |
| `db` | PostgreSQL 16 with a named volume |
| `migrate` | One-shot Prisma migrations + inventory seed; app waits for it |
| `cron` | Optional `--profile cron` container calling the expired-order endpoint hourly |

Compose overrides `DATABASE_URL` to the internal `db` service by default. Set `DOCKER_DATABASE_URL` in `.env.sandbox` / `.env.prod` to use an external Postgres. The sandbox compose publishes Postgres on `${POSTGRES_PORT:-5432}`; the production compose does not publish it. `POSTGRES_PASSWORD` is required by `docker-compose.prod.yml`.

Useful commands (sandbox; for production add `-f docker-compose.prod.yml --env-file .env.prod`):

```bash
docker compose logs -f app
docker compose ps
docker compose down          # keep database volume
docker compose down -v       # delete database volume
```

If the domain changes, rebuild the app image so the new `NEXT_PUBLIC_SITE_URL` is baked in:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build app
```

### 2.3 Compose authentication troubleshooting

- `password authentication failed for user "user"` / `Role "user" does not exist`: a host process such as `next dev`, Prisma Studio, or an npm script is reading the template `DATABASE_URL`. Set `.env.sandbox` `DATABASE_URL` to the Compose credentials (`kartagena:kartagena_dev@localhost:5432/kartagena`). Compose containers override the host to `db` and are unaffected.
- `password authentication failed for user "kartagena"`: the password stored in the Postgres volume no longer matches `POSTGRES_PASSWORD`. In sandbox, recreate the volume with `docker compose down -v`; in production, change the role password without deleting data.
- Check `docker compose ps -a`: `migrate` must exit `0` and `app` must stay `Up`.

---

## 3. Project structure

```
docs/README.md            <- this handoff
logo/logo.png             <- original supplied artwork (do not edit)
.env.sandbox.example      <- committed sandbox template
.env.prod.example   <- committed production template
.env.sandbox              <- local sandbox secrets (ignored)
.env.prod           <- production secrets (ignored)
Dockerfile                <- multi-stage runner + migrator
docker-compose.yml        <- sandbox app + Postgres + optional cron
docker-compose.prod.yml   <- production variant
.dockerignore             <- keeps env files and build output out of the image
prisma/
  schema.prisma           User/Session, Product/Inventory, Order/Payment, Appointment
  migrations/             SQL migrations (incl. add_appointments)
  seed.ts                 inventory seed from mock-data.ts
src/app/
  layout.tsx              fonts, metadata, header/footer/FAB, <html lang="es">
  globals.css             design tokens + all component styles
  page.tsx                home
  linea-creacion/page.tsx
  linea-cuidado/page.tsx
  memoria-y-raiz/page.tsx
  nosotrxs/page.tsx
  contacto/page.tsx
  admin/                  login + protected panel (products, calendar, users/new)
  checkout/result/page.tsx        Wompi return page + polling
  api/webhooks/wompi/route.ts     signed Wompi events
  api/payments/wompi/status/route.ts
  api/cron/release-expired-orders/route.ts
  not-found.tsx, robots.ts, sitemap.ts
  icon.png, apple-icon.png        <- generated by prepare:assets
src/components/
  admin/                  AdminShell, AppointmentCalendar
  Header.tsx  Footer.tsx  WhatsAppButton.tsx
  LineCard.tsx  Steps.tsx  CtaBand.tsx  PageHero.tsx
  Catalog.tsx  BookingPlanner.tsx  ContactForm.tsx
src/lib/
  admin/                  auth/products/users/appointments actions + validation
  auth/                   session/password/guards
  content.ts              ALL copy, nav, categories, links, WA messages
  whatsapp.ts             wa.me URL builder
  db.ts                   Prisma singleton + isDatabaseConfigured
  commerce/               types, validation, repositories, checkout flow
  payments/               Wompi URL/signature/transaction verification
  notifications/          seller WhatsApp Cloud notifier
scripts/
  prepare-assets.mjs      sharp + pngjs asset generation
  check-mobile.mjs        playwright-core responsive check
  run-env.mjs             load .env.<environment> then spawn a command
public/assets/
  brand/                  generated logos, isotypes, favicons, OG
  patterns/               decorative SVG used by cards
```

---

## 4. Style guidelines

### 4.1 Palette (`src/app/globals.css` → `:root`)

| Token | Hex | Use |
| --- | --- | --- |
| `--cream` | `#F3E3D0` | Page background, cream text on dark surfaces |
| `--terracotta` | `#B55A2A` | Brand accents, **large** primary CTA backgrounds only |
| `--terracotta-deep` | `#8C3F1C` | Small text, chips, hover states, CTA band background |
| `--clay-deep` | `#5E2B1D` | Sticky header background |
| `--espresso` | `#3B2313` | Primary text, dark inverse surfaces |
| `--ochre` | `#D49A3A` | Badges, lines, focus ring, non-text decoration |
| `--red` | `#A6261E` | Reserved accent |
| `--sage` | `#C7CEBE` | Alternate surface, original logo background |

Semantic tokens: `--surface-page`, `--surface-alt`, `--surface-inverse`, `--header-bg`, `--header-text`, `--header-accent`, `--text-primary`, `--text-on-dark`, `--focus-ring`, `--border-subtle`.

The sticky header uses `--header-bg` (clay-deep) with `--header-text` (cream) and `--header-accent` (ochre) for the active nav underline. The compact WhatsApp CTA uses `.btn--light` on the dark header.

### 4.2 Typography

- Display: Fraunces, weight 600/700, negative letter-spacing, used for `h1`–`h3` and the wordmark.
- Body: Plus Jakarta Sans, 400/500/600/700, 16px base, line-height 1.6.
- Craft notes: Courier Prime for the handmade/process voice.
- Fluid scale: `--text-display` `clamp(2.5rem, 9vw, 5rem)`, `--text-h2` `clamp(2rem, 6.5vw, 3.25rem)`, `--text-h3` `clamp(1.5rem, 4vw, 2rem)`, `--text-lead` `clamp(1.125rem, 3.2vw, 1.375rem)`.
- Utility classes: `.h1`, `.h2`, `.h3`, `.lead`, `.body-copy`, `.eyebrow`, `.craft-note`.

### 4.3 Layout and rhythm

- `.wrap` → `min(100% - 2×gutter, 1200px)`; gutter 20px mobile / 32px from 768px.
- `.section` / `.section--tight` → vertical padding 64px/96px (reduced on tight).
- Radii: 4px (small), 12px (cards), 24px (large), 999px (pills/buttons).
- Motion: `--duration: 200ms`; always respect `prefers-reduced-motion`.
- `<html>` has `data-scroll-behavior="smooth"` — required by Next.js 16 when using global smooth scrolling, otherwise route transitions log a warning.

### 4.4 Buttons and interactive rules

- `.btn` has `min-height: 52px` (`.btn--sm`: 44px), pill shape, bold label, 2px border.
- Variants: `.btn--primary`, `.btn--secondary`, `.btn--light`, `.btn--outline-light`, `.btn--block`, `.btn--sm`.
- **Every interactive target must be ≥44px tall**: nav links, footer links, filter chips, inputs, icon buttons.
- `:focus-visible` → 3px ochre outline with 3px offset. Never remove it.
- Mobile drawer: `role="dialog"`, focus trap, Escape to close, body scroll lock via `.mobile-menu-open`.

### 4.5 Contrast rules (both fixes are mandatory)

1. **Fix A** — small text/chips/hover states use `--terracotta-deep` (`#8C3F1C`): 5.88:1 on cream, 4.57:1 on sage. `.eyebrow`, `.craft-note`, `.filter-chip`, small primary buttons, and the whole `.cta-band` use it. The `.booking .field-hint` uses ochre on espresso.
2. **Fix B** — primary CTAs keep brand `--terracotta` `#B55A2A` **only** with a cream label at `19px / 700` (`--text-cta`), which passes AA as large text (3.75:1). Do not shrink that label or put small cream text on brand terracotta.
3. **Header** — clay-deep/cream is 9.08:1 and clay-deep/ochre is 4.61:1, so the warm dark header keeps strong contrast over cream and sage sections.

Never introduce small cream text on `#B55A2A` or small ochre text on cream.

### 4.6 Copy and brand voice

- Official name: **Kartagena Afrudas** everywhere (copy, metadata, alt text). `AFRUDOS` appears only inside the logo artwork.
- Keep Spanish orthography with accents: `raíz`, `diseño`, `conexión`, `técnicas`, `Macramé`, `Asesorías`, `Envíos`, `dedicación`, `Escríbenos`, `Línea Creación`, `Memoria y Raíz`.
- Voice: warm, ancestral, handmade, direct. Short invitations to write or book; avoid inventing product names or claims.
- Social display labels are legacy on purpose: Instagram `@Kartagenaafrudas`, TikTok `Kartagina_afrudas`; URLs are `https://www.instagram.com/kartagenaafrudas/` and `https://www.tiktok.com/@kartagena_afrudas?lang=en`. WhatsApp display `3003230109` → `https://wa.me/573003230109`.
- Change copy in `src/lib/content.ts`, never hard-code it in components.
- The `/memoria-y-raiz` Misión section reads `MANIFESTO.misionEyebrow`, `MANIFESTO.misionHeading`, and `MANIFESTO.mision` from that file.

---

## 5. Pages and interactions

| Route | Content |
| --- | --- |
| `/` | Hero with primary lockup, two line cards, manifesto teaser, 3 steps, CTA band |
| `/linea-creacion` | Six filterable category cards with WhatsApp enquiry links |
| `/linea-cuidado` | Six service cards; select one and the booking planner opens WhatsApp with a pre-filled message |
| `/memoria-y-raiz` | Manifesto with full logo artwork and pull quote |
| `/nosotrxs` | Poem in a braided layout and cards for the people who shape Kartagena Afrudas, with portrait placeholders |
| `/contacto` | Channel cards (Instagram, TikTok, WhatsApp) and contact form that composes a WhatsApp message |
| `/checkout/result` | Wompi return page; polls the status endpoint and shows confirmed, pending, failed, or retry states (noindex) |

The catalog shows the six **exact categories** as example cards; no product names or prices were invented. Replace with real photography/products when available.

`WA_MESSAGES` in `src/lib/content.ts` is functional microcopy written by the assistant — review the wording before publishing.

### 5.1 Checkout and payment flow

1. `CheckoutForm` submits the cart and customer data to `submitOrderAction`.
2. `placeOrder` validates, reserves stock transactionally, and creates a `PENDING_PAYMENT` order in Postgres.
3. The customer is redirected to Wompi Web Checkout with an integrity signature; Wompi chooses the final payment method.
4. Wompi calls `/api/webhooks/wompi` with a signed `transaction.updated` event. The route verifies the checksum, validates amount/currency/reference, and moves the order to `PAYMENT_CONFIRMED` or `PAYMENT_FAILED`.
5. When an order becomes confirmed for the first time, the seller WhatsApp notifier sends the order details to every number in `SELLER_WHATSAPP_NUMBERS`; delivery/error state is saved on the order.
6. `/checkout/result?id=<transaction-id>` polls `/api/payments/wompi/status`, which reconciles directly with the Wompi API as a fallback when webhooks are delayed.
7. Confirmation and failure transitions are idempotent; the redirect page never confirms a payment by itself.

### 5.2 Admin, roles, and scheduling

- **Access:** `/admin/login` creates a DB-backed session cookie (`ka_session`). `src/proxy.ts` redirects unauthenticated `/admin/*` to login; `requireAdminOrMod()`/`requireAdmin()` enforce role on server.
- **Roles:** `ADMIN` and `MOD` (`UserRole`). MOD manages products/stock and appointments; ADMIN also creates MOD users (`/admin/users/new`).
- **Products:** `/admin/products` CRUD + inventory (existing).
- **Appointments:** `/admin/calendar` (ADMIN+MOD). Server loads month appointments + upcoming (>= today). `AppointmentCalendar` renders current-month grid, highlights today/current week, lists day/upcoming appointments, and toggles an "Agendar cita" form. `createAppointmentAction` validates and persists (`userId` = creator). Admin sees all appointments; MOD sees own (query scoped by role).
- **Appointment fields:** `name` (required), `type` (required, free text), `description` (optional), `scheduledAt` (required, >= start of today), `address` (optional, no validation). Future: `type` can map to structured services.

---

## 6. Asset pipeline and the logo fix

- Source: `logo/logo.png`, 894×959 RGBA with flat `#C8D2C0` background. `BG` in `scripts/prepare-assets.mjs` assumes that flat color; update it if new artwork has a different background.
- `npm run prepare:assets` regenerates everything. It removes the sage background by tolerance, crops the primary mark, and derives:
  - `ka-primary-on-sage_v1.*` — full lockup on the original sage.
  - `ka-primary-transparent_v1.*` — transparent lockup.
  - `ka-primary_mono-espresso_v1.*`, `ka-primary_mono-cream_v1.*` — single-ink lockups.
  - `ka-isotype-transparent_v2.*`, `ka-isotype_mono-espresso_v2.*`, `ka-isotype_mono-cream_v2.*` — the braided heart emblem **with built-in clear space**.
  - favicons, OG image, `src/app/icon.png`, `src/app/apple-icon.png`.
- **Why `v2`:** the emblem spans `x=12..875, y=95..958`. The first crop stopped at `y=688`, cutting about a third of the bottom; the second crop included the full heart but touched the edges of the 44px nav icon. The final crop extracts the full `864×864` bounds, scales to `600×600`, then adds `60px` transparent padding on all sides (`720×720`). Old `v1` isotypes were deleted to avoid stale references.
- Header/page/footer import the `v2` isotype explicitly. If an icon still looks clipped, bump the version again — this busts the browser/Next image cache. Never edit a generated file directly; change the script and re-run it.

Rendered verification: at a 390px viewport the `.brand-mark` is 44×44 with the mark at `4,3..39,40` — 3–4px of clear space on every side.

---

## 7. Verification performed

- `npm run build` → compiled successfully, TypeScript clean, 12 static routes generated.
- Lighthouse (no device emulation) → **1.00 accessibility / best practices / SEO** on `/`, `/linea-creacion`, `/linea-cuidado`, `/memoria-y-raiz`, `/contacto`. Earlier failures (CTA band contrast, dark-surface field hint, small footer links) were fixed.
- `npm run check:mobile` → passes at 360×740 and 390×844: no horizontal overflow, single-column layouts, visible menu button, no desktop nav, no targets under 44px, no JS errors, drawer opens and closes with Escape.
- Browser interaction checks → filter chips update the grid and status, booking selection enables the WhatsApp submit and produces the correct `wa.me` URL, contact channels resolve to the exact supplied URLs, all 4 home WA links use `+57`.
- Screenshots: `C:\Users\jose.jimenez02\AppData\Local\Temp\opencode\ka-home-mobile.png`, `ka-home-desktop.png`, `ka-header-mark.png`.

---

## 8. QA steps for future changes

1. `npm run build:prod` (or `build:sandbox`) — must pass; `/checkout/result` and the API routes are dynamic, the marketing pages stay static.
2. `npm run check:mobile` — uses Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`; change that path in `scripts/check-mobile.mjs` on another machine. It starts its own dev server on port 3100.
3. Manual/Lighthouse pass at 320, 360, 390, 768, 1024, 1440px; keyboard tab order; screen reader labels; real tap test of WhatsApp links.
4. If assets changed, confirm the nav icon has visible clear space and no cached `v1` URL remains (`grep` for `isotype`).
5. Re-run Lighthouse after any color or type change; contrast regressions are the most likely failure.

---

## 9. Before deployment

1. Set `NEXT_PUBLIC_SITE_URL` to the final domain (feeds metadata base, canonical, sitemap, robots, OG, and the Wompi redirect URL).
2. Create the Postgres database, fill `.env.prod`, then run `npm run db:deploy:prod` and `npm run db:seed:prod` once. For the bundled Compose stack, `docker-compose.prod.yml` handles both through the `migrate` service.
3. Configure Wompi credentials and set the webhook URL to `https://<domain>/api/webhooks/wompi`; Wompi must send the `X-Event-Checksum` header (the route also accepts `signature.checksum`).
4. Configure WhatsApp Cloud API credentials. Business-initiated messages outside the 24-hour window need an approved template; set `WHATSAPP_ORDER_TEMPLATE_NAME` and language, or keep notifications within the service window.
5. Schedule `GET /api/cron/release-expired-orders` with `Authorization: Bearer $CRON_SECRET` to return stock from abandoned unpaid orders. Orders with a Wompi transaction attached are never expired automatically.
6. Replace the example catalog with real products/photos and write real alt text.
7. Approve the WhatsApp pre-filled messages and the TikTok display label decision.
8. Ensure admin users exist (seed) and verify roles (`ADMIN` creates MODs at `/admin/users/new`).
9. Apply DB migrations including `20261215120000_add_appointments` (`npm run db:deploy:prod`). For Neon use a direct (non-pooled) connection string for migrations.
10. Deploy `npm run build:prod` to Vercel/Netlify or any Node 20+ host, or run `docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build`. No deploy has been done yet.

---

## 10. Common recipes

- **Change a label or link:** edit `src/lib/content.ts`; social + WhatsApp strings live in `BRAND`.
- **Change a color:** edit the token in `src/app/globals.css`; keep the contrast rules in §4.5.
- **Add a page:** create `src/app/<slug>/page.tsx`, add it to `NAV_LINKS`, reuse `PageHero`, `CtaBand`, `.wrap`/`.section`.
- **Change the logo:** replace `logo/logo.png`, update `BG` in `scripts/prepare-assets.mjs` if needed, run `npm run prepare:assets`, bump asset versions in components, rebuild.
- **Change the WhatsApp number:** update `whatsappInternational` in `src/lib/content.ts`; the builder in `src/lib/whatsapp.ts` handles the rest.
- **Switch environment:** copy the template to `.env.sandbox` or `.env.prod`, run `env:check:<env>`, then use the matching `dev:*`, `build:*`, `start:*`, or `db:*` script.
- **Troubleshooting:** stale images → bump the filename version and delete `.next`; dev server dead → `npm run dev:sandbox`; port conflict → `npm run dev:sandbox -- -p <port>`.

## 11. System diagram (current)

```mermaid
flowchart LR
  subgraph Public["Public site"]
    Home["Inicio / Lineas / Nosotrxs / Contacto"]
    Checkout["Cart + Checkout"]
  end

  subgraph Admin["Admin panel (/admin)"]
    Login["Login (session cookie)"]
    Products["Productos + stock (ADMIN/MOD)"]
    Calendar["Calendario / Citas (ADMIN/MOD)"]
    Users["Crear usuario MOD (ADMIN)"]
  end

  subgraph Data["Postgres (Prisma)"]
    U["User / Session"]
    P["Product / InventoryItem"]
    O["Order / OrderItem / PaymentEvent"]
    A["Appointment"]
  end

  Wompi["Wompi Checkout + Webhook"]
  WA["WhatsApp Cloud API (seller notification)"]

  Home --> Checkout
  Checkout --> O
  Checkout --> Wompi
  Wompi -->|return/webhook/status| O
  O --> WA

  Login --> U
  Products --> P
  Calendar --> A
  Users --> U
  A --- U
```
