# IT Vidya — Version 1

**Understand Yourself. Understand Life. Think Integrally.**

IT Vidya (ITVidya.com) is a knowledge commons for inner transformation, integral thinking and lifelong learning about every part of life. This repository contains Version 1: a content-driven website of pre-rendered pages.

> **IT = Inner Transformation · Integral Thinking.** *Vidyā* is Sanskrit for knowledge that illuminates. IT Vidya is not an information-technology education site.

## What's included

| Area | Route(s) |
| --- | --- |
| Homepage | `/` |
| Explore Knowledge (integral map, search, domain & tag filters) | `/explore` |
| Eight domain pages | `/domains/{self,relationships,nature,philosophy,learning,society,work,community}` |
| Learning journeys | `/journeys`, `/journeys/[slug]` (3 journeys × 5 steps) |
| Knowledge resources | `/knowledge` (index by domain), `/knowledge/[slug]` (24 resources) |
| About, Contribute, Principles, Contact | `/about`, `/contribute`, `/principles`, `/contact` |
| SaSarjan ecosystem (shared package) | `/ecosystem` |
| SEO | `/sitemap.xml`, `/robots.txt`, Open Graph images, JSON-LD |
| Search index (lazy-loaded) | `/search-index.json` |

## Stack

- [Next.js 16](https://nextjs.org) App Router (Turbopack), React 19, TypeScript
- Tailwind CSS 4 (design tokens in `src/app/globals.css`)
- Self-hosted open-licence fonts via Fontsource: Fraunces, Source Serif 4, Source Sans 3 (SIL Open Font License)
- All illustrations are original inline SVG — no external images or hotlinked assets
- No database, CMS, accounts or analytics of its own; the only server code is the Contact Us API route, which saves to Notion

ShadCN UI was not added: native `<details>`, buttons and links covered every interaction with less JavaScript.

## Local development

Requires Node.js ≥ 20.9.

```bash
npm install
npm run dev          # http://localhost:3000
```

Quality checks:

```bash
npm run lint         # ESLint (next/core-web-vitals + TypeScript rules)
npm run typecheck    # Generates route types, then tsc --noEmit
npm run build        # Production build; also validates all content cross-references

# With a production server running (npm run start), crawl every internal link and #anchor:
npm run check:links                         # defaults to http://localhost:3000
BASE_URL=http://localhost:3100 npm run check:links
```

## Configuration

Copy `.env.example` to `.env.local` and adjust:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for canonical URLs, Open Graph, sitemap and robots. Defaults to `https://itvidya.com`. |
| `NOTION_TOKEN` | Secret of the Notion integration that saves Contact Us messages. Server only. |
| `NOTION_LEADS_DATABASE_ID` | The Notion database that receives them. Server only. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | A real, monitored address. **Leave unset until one exists.** When unset, no address is shown. When set, it appears on the Contact and Contribute pages, and the proposal form also offers "Open in email app". |

The `NEXT_PUBLIC_` values are read at build time, so rebuild after changing them.

## Shared SaSarjan ecosystem

The `/ecosystem` page and the ecosystem band in the footer come from [`@sasarjan/web-core`](https://www.npmjs.com/package/@sasarjan/web-core), pinned to an exact version (currently 0.3.1). Their wording lives in the package; this site only sets options in `src/site.config.ts` and `--swc-*` tokens in `src/app/globals.css`. Dependabot opens a weekly pull request for new releases.

The footer is rendered by route layouts (through `src/components/page-frame.tsx`) so that `/ecosystem` can ask for the condensed band. A new top-level route belongs in `src/app/(site)/`; one placed elsewhere needs its own layout using `PageFrame`.

## Contact Us form (Notion)

The form on `/contact` posts to `/api/contact`, which adds a row to our common Notion database. In Notion, give the integration behind `NOTION_TOKEN` access to that database (**••• → Connections**). The database needs these columns, with these exact names:

| Column | Type | Value |
| --- | --- | --- |
| `Name` | Title | |
| `Email` | Email | |
| `Phone` | Phone | Left out if empty |
| `Type` | Select | Always `Contact` |
| `Website` | Select | Always `itvidya.com` |
| `Message` | Text | Topic, message, then the page path and referrer |

Links can prefill the form: `/contact?topic=correction&about=<resource-slug>`. The proposal form on `/contribute` hands its text over in the same way, for the visitor to check and send.

If a setting is missing or Notion refuses the row, the visitor sees an error and the reason is written to the server log.

## Deployment

The contact form needs a server, so use Vercel or any Node host:

```bash
npm run build && npm run start
```

On Vercel, import the repository; no extra configuration is needed. Set the environment variables above in the project settings.

## Content model

All content lives in typed local files under `src/content/`:

```
src/content/
  schema.ts            # Types for domains, resources, journeys, epistemic labels, licences
  site.ts              # Site name, URLs, navigation, contact config, default licence
  domains.ts           # The eight learning domains
  resources/*.ts       # Knowledge resources, one file per domain (3 each)
  journeys.ts          # Three five-step learning journeys
  principles.ts        # Knowledge Commons Principles
```

Key ideas in the schema:

- **Epistemic labels.** Each resource section may declare a `kind` — `evidence`, `interpretation`, `perspective`, `plural`, `hypothesis` or `practice` — rendered as a visible label so readers can tell established evidence from interpretation, philosophical perspective, open question and reflective exercise.
- **Editorial metadata.** Every resource has an author/attribution, `status`, `review.stage` (`editorial-draft` → `editor-reviewed` → `peer-reviewed`), dates, an optional AI-assistance disclosure, an optional care note (for health/psychology/finance topics) and an optional licence override.
- **Reading time** is computed from the text, not hand-entered.
- **Validation.** `src/lib/content.ts` checks slugs, related-resource links, domain relations and journey references when the build loads content. A broken reference fails the build.

### Adding a resource

1. Add an object to the relevant `src/content/resources/<domain>.ts` file (copy an existing one).
2. Use a unique kebab-case `slug`; list 2–3 `related` slugs.
3. Label sections with an appropriate `kind`. Never invent quotations, studies or citations; `references` are "further reading", not proof.
4. Set `review.stage` honestly and keep or remove `aiAssistance` as appropriate.
5. Run `npm run build` — it fails if any reference is broken. The new page, sitemap entry, search index entry and OG image are generated automatically.

## Project structure

```
src/app/                # Routes (App Router), sitemap, robots, OG images, search index
src/site.config.ts      # Settings for the shared SaSarjan footer band and /ecosystem
src/components/         # Header, footer, cards, integral map, glyphs, explore browser,
                        # journey stepper, proposal form, shared UI
src/lib/content.ts      # Content accessors, validation, labels, search index
src/lib/seo.ts          # Per-page metadata helper (canonical, Open Graph, Twitter)
src/lib/og.tsx          # Open Graph image template
scripts/check-links.mjs # Internal link and anchor crawler
docs/                   # Implementation and verification report
```

## Licensing

- **Code:** no licence has been chosen yet; add one before inviting outside code contributions.
- **Content:** © IT Vidya, all rights reserved, with an open licence under consideration. No Creative Commons designation is claimed until contributor permissions support it. See `/principles#licensing`.
- **Fonts:** SIL Open Font License 1.1 (Fraunces, Source Serif 4, Source Sans 3).

## Editorial status

The 24 initial resources and three journeys were drafted with AI assistance for the Version 1 launch. They are labelled on-site as an initial edition awaiting human editorial and subject-matter review. Further-reading entries list well-known works by title, author and year; editors should verify bibliographic details during review.
