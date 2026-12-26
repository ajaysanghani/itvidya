# Changing the brand

Everything is in `brand.ts` in this folder. No page or stylesheet needs a change.

1. **Logo:** put three files in `public/brand/`: one for light backgrounds, one for dark, and a square favicon (SVG or PNG). Then write their paths under `logo` in `brand.ts`, for example `onLight: "/brand/logo.svg"`.
2. **Colour:** change `deep`. The pages, the text and the five levels are all worked out from it.
3. **Font:** install one with Hindi and English letters (`npm install @fontsource/its-name`). Change the import in `fonts.css`, and both lines under `fonts` in `brand.ts`.
4. **Name, tagline, corners and the dot's speed:** these are in `brand.ts` too.
5. Run `npm run check:brand`. It tells you if any text became hard to read or a file is missing.
6. Run `npm run dev` and open <http://localhost:3000/brand> to see everything on one page. Then push to main.
