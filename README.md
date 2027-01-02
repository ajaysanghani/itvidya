# IT Vidya, version 2

**जवाब मशीन दे देगी। समझना आपको ही है।** Machines can answer. Only you can understand.

[itvidya.com](https://itvidya.com) is one path of five questions for people doing serious inner work: Taste, Judgement, Vision, Agency and Wisdom, from the outside in. Each question is for one week. IT stands for Inner Transformation. This is not an information-technology site.

## What to change, and where

| To change | Open |
| --- | --- |
| Logo, colours, font, corner radius, speed of the dot | `src/brand/brand.ts`, with the steps in [`src/brand/README.md`](src/brand/README.md) |
| The five levels: questions, practices, long reads, source passages | `src/content/levels.ts` |
| All other words: home, Source, Contact, menu, footer | `src/content/site.ts` |
| Who has reviewed the words | `reviewer` in `src/content/site.ts` |
| Topics in the contact form | `src/lib/contact.ts` |

Hindi inside a text is marked as Hindi automatically. A link inside a text is written `[like this](https://example.org)`.

**To add a long read or a source passage,** fill in `longRead` or `sourcePassage` on a level in `levels.ts`. The page shows it only when it is filled in:

```ts
sourcePassage: { text: "…", book: "…", page: "पृ. 45" },
longRead: { title: "…", author: "…", paragraphs: ["…", "…"] },
```

## Pages

| Page | Address |
| --- | --- |
| Home: one screen per level | `/` |
| The levels | `/taste`, `/judgement`, `/vision`, `/agency`, `/wisdom` |
| Where this comes from | `/source` |
| Bring your question (contact form) | `/contact` |
| SaSarjan ecosystem (shared package) | `/ecosystem` |
| Brand check, for the team only. In no menu, and closed to search engines | `/brand` |

Addresses from version 1 redirect to `/source` or `/` (see `next.config.ts`).

## Run and check

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev            # http://localhost:3000

npm run lint
npm run typecheck
npm run check:brand    # one place for the brand, and all text readable
npm run build
npm run check:links    # with `npm run start` running in another terminal
```

A push to `main` goes live on Vercel.

## Settings

Copy `.env.example` to `.env.local`. The live values are in the Vercel project.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | The site's own address, for search engines and share images. Defaults to `https://itvidya.com`. |
| `NOTION_TOKEN` | Secret of the Notion integration that saves contact messages. Server only. |
| `NOTION_LEADS_DATABASE_ID` | The Notion database that receives them. Server only. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | A real, monitored address, shown on the Contact page. Leave unset until one exists. |

The `NEXT_PUBLIC_` values are read when the site builds, so rebuild after changing them.

## Contact form (Notion)

The form posts to `/api/contact`, which adds a row to our common Notion database. In Notion, give the integration behind `NOTION_TOKEN` access to that database (**••• → Connections**). The database needs these columns, with these exact names:

| Column | Type | Value |
| --- | --- | --- |
| `Name` | Title | |
| `Email` | Email | |
| `Phone` | Phone | Left out if empty |
| `Type` | Select | Always `Contact` |
| `Website` | Select | Always `itvidya.com` |
| `Message` | Text | Topic, message, then the page path and referrer |

`/contact?topic=study` opens the form with that topic chosen. If a setting is missing or Notion refuses the row, the visitor sees an error and the reason is written to the server log.

If analytics are ever added, name them on the Source page. It tells visitors what is kept about them.

## How it is built

- [Next.js 16](https://nextjs.org), React 19, TypeScript and Tailwind CSS 4. No database, accounts or analytics.
- `src/app/globals.css` holds the styles. It takes every colour, the font, the corner radius and the speeds from the brand file.
- `src/components/figure.tsx` is the figure of four rings and a centre. `descent.tsx` moves its dot while the home page scrolls. Nothing else on the site moves, and the dot rests when a visitor asks their device for less motion.
- `src/lib/images.tsx` draws the share images and favicon while the site builds. Keep their words in English: `next/og` does not join Hindi letters correctly.
- The font is [Tiro Devanagari Hindi](https://fontsource.org/fonts/tiro-devanagari-hindi), under the SIL Open Font License.

## Shared SaSarjan ecosystem

`/ecosystem` and the footer come from [`@sasarjan/web-core`](https://www.npmjs.com/package/@sasarjan/web-core), pinned to an exact version. The wording of `/ecosystem`, the footer's design, the family logos, the Bharat SaSarjan banner and the WhatsApp invite live in that package. ITVidya's own footer links and tagline stay here: the top of `src/site.config.ts` says where to change each. The `--swc-*` tokens are in `src/app/globals.css`. Dependabot opens a weekly pull request for new releases.

## Version 1

The earlier library of eight domains, 24 articles and three journeys is commit `33d1554`. To bring it back whole:

```bash
git restore --source=33d1554 --staged --worktree . && git commit -m "Bring back version 1" && git push
```

## Rights

- **Code:** no licence has been chosen yet.
- **Words:** © IT Vidya. Short passages may be quoted with credit.
