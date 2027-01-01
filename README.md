# eShop

E-commerce platform in an Nx 24 monorepo.

| Path                | What it is                                       | Local URL                  |
| ------------------- | ------------------------------------------------ | -------------------------- |
| `apps/storefront`   | Customer storefront, Next.js 16                  | http://localhost:3000      |
| `apps/admin`        | Admin portal, Angular 22 (standalone, zoneless)  | http://localhost:4200      |
| `apps/api`          | Backend API, FastAPI                             | http://localhost:8000/docs |
| `libs/shared-types` | TypeScript types generated from the API's schema |                            |
| `libs/ui-tokens`    | Design tokens and Tailwind preset for both apps  |                            |
| `libs/utils`        | Small shared helpers, such as price formatting   |                            |
| `infra`             | Docker Compose services for local development    |                            |

## Prerequisites

- Node.js 22.22.3+ or 24.15+
- pnpm 10: `npm install -g pnpm@10.34.10`
- [uv](https://docs.astral.sh/uv/getting-started/installation/), which manages Python 3.12+ and the API's packages
- Docker Desktop, or Docker Engine with Compose

## Run it locally

```sh
pnpm install
cp .env.example .env
pnpm infra:up
pnpm db:seed
pnpm dev
```

## Scripts

| Command                                   | What it does                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm dev`                                | Runs the storefront, admin portal, API and worker together              |
| `pnpm dev:storefront` / `:admin` / `:api` | Runs one app                                                            |
| `pnpm dev:worker`                         | Runs only the background worker                                         |
| `pnpm dev:payments`                       | Simulates Razorpay, to try the checkout without an account there        |
| `pnpm build`                              | Builds the storefront and admin portal                                  |
| `pnpm lint`                               | ESLint for TypeScript, Ruff for Python                                  |
| `pnpm test`                               | Vitest for TypeScript, Pytest for Python                                |
| `pnpm openapi-types`                      | Exports the API schema and regenerates the types in `libs/shared-types` |
| `pnpm format` / `format:check`            | Prettier                                                                |
| `pnpm check:images`                       | Fails when a picture in the repository is not WebP                      |
| `pnpm db:migrate`                         | Brings the database tables up to date                                   |
| `pnpm db:seed`                            | Runs the migrations, then adds any missing sample products              |
| `pnpm infra:up` / `:down` / `:logs`       | Controls PostgreSQL, Redis, Meilisearch and Mailpit                     |
| `pnpm docker:up` / `:seed` / `:down`      | Builds and runs the whole shop in Docker                                |

`pnpm infra:down` keeps your data, which lives in named Docker volumes.

## Storefront

Code is grouped by domain under `apps/storefront/src`: `catalog/`, `cart/`, `checkout/`, `delivery/`, `festivals/` and `saved/`
(wishlist and recently viewed), plus `home/`, `layout/`, `ui/` and `core/`. The files in `app/` only
fetch data and put the pieces together.

- The whole shop takes the colours of a festival by itself, using today's date in India: header, buttons,
  links, page tint, footer and the banner on the home page. `festivals/shop-theme.ts` works the colours out
  from two that each festival sets, and replaces the normal design tokens. The dates are in
  `festivals/festival-calendar.ts`. On the home page the header follows the colour of the banner's current
  slide (`home/header-colour.tsx`). Festivals that follow the moon need new dates each year; 2027 is filled in.
  Set `STORE_DATE=2027-10-29` in `.env` and restart to see the shop on another day.
- The storefront reads everything from the API, so run `pnpm dev`, not `pnpm dev:storefront` alone.
- Build every page from the controls in `ui/`. They follow the shadcn/ui pattern: Radix UI for keyboard
  and screen reader behaviour, styled with the tokens from `libs/ui-tokens`. Do not use a native
  `<select>`, checkbox, radio button or slider.
- The look (black and white, colour from the products, one accent) is described in `libs/ui-tokens/README.md`.
- Staff arrange the home page in the admin portal, see [Home page sections](#home-page-sections). The products in
  its banner are listed in `home/hero-slides.ts`.
- The product filters live in the page address, for example `/products?category=clothing&option=Colour:Navy`.
  Picks in the filter column apply 600ms after the last one, so several make one request. The API lists every
  filter of the search and category, with a count of 0 when nothing matches, so the column keeps its height.
- Link with `ui/link.tsx`, not `next/link`. It shows the progress line, and lets a quick page replace the old one
  directly. Do not fade pages in: the page would be blank for a moment, which looks like a flicker.
  The splash screen and pull to refresh are in `layout/`.
- The page shows before its data. Load data in a component of its own inside `<Suspense>`, with a skeleton
  from `catalog/catalog-skeletons.tsx` or one built from `ui/skeleton.tsx` as the fallback. A page that
  must wait for its data has a `loading.tsx`. Give a skeleton the size of the real thing, so nothing jumps.
- Put the skeleton of a `loading.tsx` or `<Suspense>` inside `ui/page-skeleton.tsx`. React keeps a skeleton on the
  screen for at least 300ms, so after a press on a link it shows only when the page takes longer than 250ms.
  The first page of a visit shows its skeletons at once.
- For products without filters use `fetchProductCards`. It is about four times as quick as `fetchProducts`.
- Categories are cached for 5 minutes, because they carry no prices. Never cache anything with a price or stock.
- Data that the browser loads by itself must load again when `useRefreshCount()` changes (`core/refresh.ts`).
- The cart, wishlist, recently viewed products and pincode are saved in the browser (`core/browser-store.ts`).
  The wishlist of a signed-in shopper is also saved in their account (`saved/wishlist-sync.ts`).
  They hold ids only, and the API supplies names, prices and stock.
- **Placeholders to replace:** delivery estimates in `apps/api/app/delivery/service.py` are made up, and
  `product-illustrations.tsx` draws the products that have no photo, the category tiles and the promotions on the home page.

## Payments and background work

1. The page `/checkout` calls `POST /checkout` with an `Idempotency-Key` header (a new random key per checkout).
   The API saves an unpaid order, reserves its stock and creates a Razorpay order.
2. The browser opens Razorpay Checkout with the returned `razorpay_order_id`.
3. Razorpay calls `POST /payments/razorpay/webhook`. Only this signed call marks an order as `PAID`.
   Meanwhile the page `/checkout/orders/{order_id}` polls the API until it does.
   A shopper who closes the payment window, or comes back to `/checkout` without having paid, releases the
   stock at once through `POST /checkout/cancel`.
4. The worker sends the email. It also cancels orders that stay unpaid for 30 minutes and releases
   their stock. A payment that arrives after that is refunded in full, automatically.

To add background work, call `add_event` from `app/outbox/service.py` before you commit, and add a
handler in `app/outbox/handlers.py`. A failing event is retried for about three hours, then gets the
status `FAILED` in `outbox_events`. To run it again, set `status` to `PENDING` and `attempts` to 0.

To try the checkout without a Razorpay account, put the five simulator lines from `.env.example` in `.env`,
restart `pnpm dev`, and run `pnpm dev:payments` in a second terminal. Its payment window has buttons to pay,
to fail and to close. The API still checks a signed webhook, as with the real Razorpay.

To try real test payments:

- Put your Razorpay test keys and a webhook secret of your choice in `.env`.
- Razorpay cannot reach `localhost`, so expose port 8000 through a tunnel such as ngrok or cloudflared.
- In the Razorpay dashboard (test mode), add the webhook `https://<tunnel>/payments/razorpay/webhook`
  with the same secret and these events: `payment.authorized`, `payment.captured`, `payment.failed`,
  `order.paid`, `refund.processed` and `refund.failed`.
- Keep payment capture on automatic, which is Razorpay's default.

**Before launch:** delivery is free (`SHIPPING_PAISE` in `app/delivery/service.py`), and `tax_paise`
stays 0 until products have a GST rate.

## Accounts and sign-in

We run our own login. The code is in `apps/api/app/auth`, `apps/storefront/src/auth` and `apps/admin/src/app/auth`.

- **Two parts.** The page keeps an access token (a JWT, 15 minutes) in memory. A cookie that scripts cannot
  read gets the next one from `POST /auth/{client}/refresh`. The storefront and the admin portal each have
  their own cookie.
- **Sessions** are rows in `auth_sessions`. The API reads the row and the user on every request, so signing out,
  a new role or `is_active = false` works at once. Shoppers stay signed in for 30 days after their last visit,
  staff for 12 hours.
- **Passwords** are hashed with Argon2id. Changing one signs out the other devices, and a reset signs out all of them.
- **Emails** (confirm address, reset password, password changed) go through the outbox, so the worker must run.
  Locally they arrive in Mailpit, at http://localhost:8025. Staff reset their password on the storefront too.
- **Attempts are limited** in Redis. If Redis is down, sign-in keeps working without the limits.
- To guard an endpoint, use `require_customer`, `find_customer` (guests too), `require_staff` or `require_admin`
  from `app/auth/dependencies.py`. In the storefront, call the API with `sendAsCustomer`.

**Before launch:**

- Set `AUTH_JWT_SECRET`, `STOREFRONT_URL` and `API_CORS_ORIGINS`. Serve the storefront, the portal and the API over https
  on one domain, such as `shop.example.com` and `api.example.com`. Browsers do not send the cookie across domains.
- Behind a proxy, start Uvicorn with `--proxy-headers --forwarded-allow-ips <proxy address>`. Otherwise all shoppers
  share one address, and so one limit.

## Admin portal

Orders, products, inventory and the home page, at http://localhost:4200. Code is grouped by domain under
`apps/admin/src/app`. Its endpoints are under `/admin` in the API.

**Signing in.** Staff use an email address and a password. Create the first account from a terminal.
It asks for the email, name and password:

```sh
pnpm staff:create                 # an ADMIN
pnpm staff:create --role STAFF
```

Run it again with the same email to change the role or the password. It also turns a customer's account into
a staff one. With Docker, use `pnpm docker:staff`.

| Role    | Can do                                                                                    |
| ------- | ----------------------------------------------------------------------------------------- |
| `STAFF` | See everything, adjust stock, mark orders as shipped and delivered                        |
| `ADMIN` | The same, plus change products, prices and the home page, and cancel orders with a refund |

- Add new admin routers to `apps/api/app/admin.py`, not to `main.py`. That file holds the staff check.
- The portal finds the API through the `api-url` tag in `apps/admin/src/index.html`.
- Angular Material takes its colours from `libs/ui-tokens`, through `apps/admin/src/material-theme.scss`.

## Home page sections

Under "Home page" in the admin portal, staff add, remove, hide, sort and edit the sections of the shop's
home page, with a preview beside the list.

- Every change is saved to a draft at once. Shoppers see it after "Publish", at their next visit.
- "Earlier versions" lists what was published before, and copies a version back into the draft.
- The page is one ordered list of sections in `page_drafts` and `page_versions`. The newest version is live.
  Until the first one is published, the shop shows `app/pages/default_sections.py`.
- The preview is the storefront's page `/preview/home`. Its link carries a signed key that works for two hours.
  It needs the right `STOREFRONT_URL`.
- The banner fills itself by date, with the festivals. The header takes its colour only when it is the first section.
- To add a section type: add it to `PageSection` in `app/pages/schemas.py` and run `pnpm openapi-types`. Then add
  its component to `home/home-sections.tsx` in the storefront, and its name and settings to `pages/` in the portal.

## Product photos and videos

Open a product in the admin portal to upload, describe, sort and delete them. A product can have 20.
The first one is the main picture in lists, search and the cart.

- Photos: JPEG, PNG, WebP or AVIF, up to 20 MB. The API stores them as WebP in two sizes, without
  hidden data such as the place where they were taken. Shoppers only ever get WebP.
- Pictures added to the code must be WebP too. CI checks it. Drawings can be SVG.
- The product page shows them in a carousel at 6:5. Other shapes fit inside it, with a grey edge.
- Videos: MP4 or WebM, up to 200 MB. They are stored as they are, so hidden data stays in them.
  Use H.264 for MP4, because not every browser plays H.265. The portal takes a still picture from each video.
- Files are saved in `uploads/`, which Git ignores. Back it up together with the database.
- The worker removes the files of deleted photos and videos.
- To move to a cloud store, copy `uploads/` there, set `MEDIA_URL` to its address, and replace the class
  in `apps/api/app/core/storage.py`. The database holds only the file names.

## Docker

`pnpm docker:up` builds the images and starts everything at the usual addresses. Stop `pnpm dev`
first, because both use ports 3000, 4200 and 8000. Run `pnpm docker:seed` once for the sample products.
It uses the same database as `pnpm dev`. For other Compose commands, use for example `pnpm docker logs -f api`.

| Image        | Settings                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------- |
| `api`        | The API's variables in `.env.example`. The worker and migrations run from this image too |
| `storefront` | `API_INTERNAL_URL` at start. `NEXT_PUBLIC_API_URL` is fixed when the image is built      |
| `admin`      | `API_URL` at start                                                                       |

- Run migrations with `alembic upgrade head`, and the worker with `python -m app.outbox.worker`.
- Uploads are kept in `uploads/`, as with `pnpm dev`. On Linux, let the container write there first:
  `mkdir -p uploads && sudo chown 1001 uploads`.
- The Compose files are for your computer and CI. They are not set up for a public server.

## CI/CD

`.github/workflows/ci.yml` runs three checks on every pull request:

| Check                     | What it does                                                                 |
| ------------------------- | ---------------------------------------------------------------------------- |
| Lint and format           | Prettier, ESLint, Ruff, and that `libs/shared-types` matches the API         |
| Test                      | Vitest, and Pytest with a real PostgreSQL                                    |
| Build and start in Docker | Builds the images, runs the migrations and checks that all three apps answer |

After a merge to `main` the same checks run again. If they pass, the images are published to
`ghcr.io/flexmindinnovations/eshop/` as `api`, `storefront` and `admin`, tagged with the commit and `latest`.

Before you deploy the storefront image, set the repository variables `NEXT_PUBLIC_API_URL` and
`NEXT_PUBLIC_RAZORPAY_KEY_ID` in GitHub under Settings > Secrets and variables > Actions > Variables.
Nothing is deployed to a server yet.

## Vercel

`vercel.json` describes one Vercel project on one domain. It has not been deployed yet.

| Part         | Kind                  | Address                           |
| ------------ | --------------------- | --------------------------------- |
| `storefront` | Service (Next.js)     | `/`                               |
| `admin`      | Service (static)      | `/admin`                          |
| `api`        | Service (FastAPI)     | `/api`                            |
| `worker`     | Daemon (beta, Docker) | none, and only runs in production |

The storefront's server calls the API through a binding, which sets `API_INTERNAL_URL`. Browsers use `/api`.

Set these in the Vercel project:

- `DATABASE_URL` (`postgresql+asyncpg://...`) and `REDIS_URL`, from hosted services.
- If `DATABASE_URL` points at Supabase's pooler (`*.pooler.supabase.com`), the API uses its
  transaction mode on port 6543. Session mode allows too few clients for serverless functions.
- `AUTH_JWT_SECRET`, at least 32 random characters.
- `STOREFRONT_URL` and `API_CORS_ORIGINS`, the shop's public address. The worker needs the first one.
- `MEILI_URL`, `MEILI_MASTER_KEY`, the `SMTP_` settings and the `RAZORPAY_` keys.
- `NEXT_PUBLIC_RAZORPAY_KEY_ID`, the same as `RAZORPAY_KEY_ID`.

Run `uv run alembic upgrade head` against the database from your own computer. A deployment does not do it.

**Photo and video uploads** need a public Vercel Blob store connected to the project, which sets
`BLOB_READ_WRITE_TOKEN`. The admin portal then sends each file straight to Blob, because a request
through the API is limited to 4.5 MB. Without the token, files are kept in a folder as on a developer's
computer.

## Changing the API

The Pydantic models in `apps/api` are the source of truth. After changing one, run
`pnpm openapi-types` and commit the updated files in `libs/shared-types`.

## Changing the database

Models live in each domain's `models.py` under `apps/api/app`. After changing one, create a
migration, read it, and apply it:

```sh
cd apps/api
uv run alembic revision --autogenerate -m "add product weight"
uv run alembic upgrade head
```

- Add new model classes to `app/models.py`, or Alembic will not see them.
- Alembic does not notice changed CHECK constraints, which includes new enum values. Write those by hand.
- `uv run alembic downgrade -1` undoes the last migration.

The API's database tests recreate their own database, `eshop_test`, on each run. They are
skipped when PostgreSQL is not running, except in CI, where they fail.

## How this workspace was created

These commands are a record. You do not need to run them again.

```sh
npx create-nx-workspace@24.2.1 eshop --preset=apps --workspaces=false --packageManager=pnpm --formatter=prettier --linter=eslint --nxCloud=skip --aiAgents=none --interactive=false
cd eshop

pnpm add -D -w @nx/next@24.2.1 @nx/angular@24.2.1 @nx/eslint@24.2.1 @nx/vitest@24.2.1 @nx/react@24.2.1 openapi-typescript

# Generate the Angular app first. Its generator needs Vitest 4, and the Next.js generator installs Vitest 5 if none is present.
pnpm nx g @nx/angular:application apps/admin --name=admin --style=css --prefix=admin --unitTestRunner=vitest-angular --e2eTestRunner=none --linter=eslint --port=4200 --tags=scope:admin,type:app
pnpm nx g @nx/next:application apps/storefront --name=storefront --style=css --unitTestRunner=vitest --e2eTestRunner=none --linter=eslint --tags=scope:storefront,type:app

pnpm nx g @nx/js:library libs/shared-types --name=shared-types --importPath=@eshop/shared-types --bundler=none --unitTestRunner=vitest --linter=eslint --minimal --tags=scope:shared,type:lib
pnpm nx g @nx/js:library libs/ui-tokens --name=ui-tokens --importPath=@eshop/ui-tokens --bundler=none --unitTestRunner=vitest --linter=eslint --minimal --tags=scope:shared,type:lib
pnpm nx g @nx/js:library libs/utils --name=utils --importPath=@eshop/utils --bundler=none --unitTestRunner=vitest --linter=eslint --minimal --tags=scope:shared,type:lib
```

`apps/api` has no generator. It is a plain uv project (`apps/api/pyproject.toml`) with an Nx `project.json` that runs its commands.
