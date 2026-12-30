# 1964½–1970 Mustang Parts Guide

Live site: https://mustangprojectguide.vercel.app

A comparison guide for first-generation Mustang parts, 1964½ through 1970.
Pick a model year, browse the left-menu categories, and open a part or kit to
see its details, fitment years, price range and install notes in the detail
pane. Each item links out to the maker's site; this site does not sell anything.

## Status

- **Live:** Suspension, starting with upper control arms (factory and tubular)
  and complete kits.
- **Next:** remaining suspension sections, then Steering, then Brakes.
- Categories without parts yet show "Soon" in the menu.

Catalog data is researched from manufacturer and vendor sources, never
invented. Verify fitment with the manufacturer before buying.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript, deployed on Vercel.
- Data in Neon Postgres (`neon-mustang-database`), loaded in `lib/data.ts`
  with `@neondatabase/serverless`. The left menu's categories and
  subcategories come from the `categories` table. Pages are static and
  revalidate hourly.
- Year photos are in Vercel Blob; product photos in `public/photos`.

## Code map

- `lib/data.ts`: server-only database queries (kits, parts, categories, years, brands, site settings, labels)
- `lib/catalog.ts`: client-safe types and pure helpers
- `lib/menu.ts`: builds the left menu from the Neon categories
- `lib/site.ts`: public URL (metadata, sitemap, robots); site name/description are in the `site_settings` table
- `components/CatalogProvider.tsx`: hands the catalog to client components
- `components/HomeClient.tsx`, `CategorySidebar.tsx`, `YearSelector.tsx`,
  `PartsWorkspace.tsx`, `PartDetailPane.tsx`: the home page layout
- `app/`: home, `kits/[slug]`, `parts/[slug]`, `sitemap.ts`, `robots.ts`,
  `not-found.tsx`, `error.tsx`
- `lib/types.ts`: catalog types (all values come from Neon tables)
- `docs/photos-needed.csv`: running list of part photos still needed

## Run locally

```bash
npm install
cp .env.example .env.local   # paste a Neon connection string (use a dev branch)
npm run dev
```

Open http://localhost:3000

Connection string, first one set wins: `DATABASE_URL_READONLY` (read-only
role, preferred), `DATABASE_URL_DATABASE_URL` (set by the Vercel + Neon
integration), `DATABASE_URL`. The build fails with a clear error if none is set.

Photos come from the `photo` column on `kits` and `parts`. Year photos and
notes come from the `years` table.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```

CI (`.github/workflows/ci.yml`) runs the same checks on every PR and push to
`main`, building against a Neon dev branch.

## License

Source code: MIT. Site content, catalog data and photos: all rights reserved.
See [LICENSE](LICENSE).
