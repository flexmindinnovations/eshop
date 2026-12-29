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
| `pnpm dev`                                | Runs the storefront, admin portal and API together                      |
| `pnpm dev:storefront` / `:admin` / `:api` | Runs one app                                                            |
| `pnpm build`                              | Builds the storefront and admin portal                                  |
| `pnpm lint`                               | ESLint for TypeScript, Ruff for Python                                  |
| `pnpm test`                               | Vitest for TypeScript, Pytest for Python                                |
| `pnpm openapi-types`                      | Exports the API schema and regenerates the types in `libs/shared-types` |
| `pnpm format` / `format:check`            | Prettier                                                                |
| `pnpm db:migrate`                         | Brings the database tables up to date                                   |
| `pnpm db:seed`                            | Runs the migrations, then adds any missing sample products              |
| `pnpm infra:up` / `:down` / `:logs`       | Controls PostgreSQL, Redis, Meilisearch and Mailpit                     |

`pnpm infra:down` keeps your data, which lives in named Docker volumes.

## Storefront

Code is grouped by domain under `apps/storefront/src`: `catalog/`, `cart/`, `delivery/` and `saved/`
(wishlist and recently viewed), plus `home/`, `layout/`, `ui/` and `core/`. The files in `app/` only
fetch data and put the pieces together.

- The storefront reads everything from the API, so run `pnpm dev`, not `pnpm dev:storefront` alone.
- Build every page from the controls in `ui/`. They follow the shadcn/ui pattern: Radix UI for keyboard
  and screen reader behaviour, styled with the tokens from `libs/ui-tokens`. Do not use a native
  `<select>`, checkbox, radio button or slider.
- The product filters live in the page address, for example `/products?category=clothing&option=Colour:Navy`.
- The cart, wishlist, recently viewed products and pincode are saved in the browser (`core/browser-store.ts`).
  They hold ids only, and the API supplies names, prices and stock.
- **Placeholders to replace:** delivery estimates in `apps/api/app/delivery/service.py` are made up, and
  `product-illustrations.tsx` draws the sample products until products have photos.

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
