# Changing the brand

Everything is in `brand.ts` in this folder. No page or stylesheet needs a change.

1. **Logo:** put the files in `public/brand/`: with and without the tagline, each for light and dark backgrounds, and two square icons (browser tab and phone). Then write their paths, widths and heights under `logo` in `brand.ts`. Give new files new names, so that browsers do not show the old ones.
2. **Colour:** change `deep`. The pages, the text and the five levels are all worked out from it.
3. **Font:** install one with Hindi and English letters (`npm install @fontsource/its-name`). Change the import in `fonts.css`, and both lines under `fonts` in `brand.ts`.
4. **Name, tagline, corners and the dot's speed:** these are in `brand.ts` too.
5. Run `npm run check:brand`. It tells you if any text became hard to read or a file is missing.
6. Run `npm run dev` and open <http://localhost:3000/brand> to see everything on one page. Then push to main.
