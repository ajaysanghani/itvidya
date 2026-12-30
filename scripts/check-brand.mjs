#!/usr/bin/env node
/**
 * Checks that the brand can still be changed in one place, and that it can be read.
 *
 * 1. No colour or logo file is written anywhere in src/ outside src/brand/.
 * 2. Every pair of text and background colours has a contrast of at least 4.5 to 1.
 * 3. Every file named in brand.ts exists, and the logo has a version for light and for dark backgrounds.
 *
 * Usage: npm run check:brand
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];

/* 1. Colours and logo files outside the brand kit */

const strayPatterns = [
  [/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi, "colour"],
  [/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi, "colour"],
  [/\b(?:bg|text|border|outline|ring|fill|stroke|decoration|accent|caret|from|via|to)-(?:black|white|[a-z]+-\d{2,3})\b/g, "colour"],
  [/(?:color|background|fill|stroke|border|outline)[\w-]*["']?\s*[:=]\s*[{"'\s]*(?:black|white|red|green|blue|gr[ae]y|orange|yellow)\b/gi, "colour"],
  [/["'(](?:\/|public\/)brand\/[\w./-]+\.\w+/g, "logo file"],
];

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return full === path.join(root, "src", "brand") ? [] : files(full);
    return /\.(?:tsx?|css|svg)$/.test(entry.name) ? [full] : [];
  });
}

const scanned = files(path.join(root, "src"));
for (const file of scanned) {
  fs.readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      for (const [pattern, kind] of strayPatterns) {
        for (const [found] of line.matchAll(pattern)) {
          problems.push(`${path.relative(root, file)}:${i + 1} has its own ${kind}: ${found.trim()}. Move it to src/brand/brand.ts.`);
        }
      }
    });
}

/* 2 and 3. The brand itself: brand.ts is turned into JavaScript in a temporary folder and loaded */

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "check-brand-"));
try {
  for (const name of ["derive", "brand"]) {
    const source = fs.readFileSync(path.join(root, "src", "brand", `${name}.ts`), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    fs.writeFileSync(path.join(temp, `${name}.mjs`), outputText.replace(/from "\.\/(\w+)"/g, 'from "./$1.mjs"'));
  }
  const load = (name) => import(pathToFileURL(path.join(temp, `${name}.mjs`)).href);
  const { contrast } = await load("derive");
  const { brand } = await load("brand");

  let pairs = 0;
  const pair = (what, text, background) => {
    pairs += 1;
    const ratio = contrast(text, background);
    if (ratio < 4.5) problems.push(`${what} is hard to read: ${text} on ${background} is ${ratio.toFixed(1)} to 1, and it needs 4.5.`);
  };
  const { colors, cloths, logo, fonts } = brand;

  // Running text on every plain ground, and on the light washes behind notices and selected items.
  for (const ground of ["cotton", "cottonDeep", "paper", "indigoWash"]) {
    for (const text of ["ink", "inkSoft", "indigo"]) pair(`${text} on ${ground}`, colors[text], colors[ground]);
  }
  for (const message of ["leaf", "madder"]) {
    pair(`ink on ${message}Wash`, colors.ink, colors[`${message}Wash`]);
    for (const ground of ["cotton", "paper", `${message}Wash`]) pair(`${message} on ${ground}`, colors[message], colors[ground]);
  }
  // Buttons, also under the pointer, and the short messages at the edge of the screen.
  for (const ground of ["indigo", "indigoStrong", "indigoDeep", "madder"]) pair(`cotton on ${ground}`, colors.cotton, colors[ground]);
  // Every cloth: its text, its quieter text, and a button on it, also under the pointer.
  for (const [name, { ground, text, soft, knot }] of Object.entries(cloths)) {
    pair(`Text on the ${name} cloth`, text, ground);
    pair(`Quieter text on the ${name} cloth`, soft, ground);
    pair(`A button under the pointer on the ${name} cloth`, ground, knot);
  }

  for (const name of ["onLight", "onDark", "withTaglineOnLight", "withTaglineOnDark", "symbol"]) {
    const src = logo[name]?.src;
    if (!src) problems.push(`The logo needs ${name} in brand.ts.`);
    else if (!fs.existsSync(path.join(root, "public", src))) problems.push(`brand.ts names ${src}, but public${src} does not exist.`);
  }
  for (const file of [fonts.shareHeading, fonts.shareText]) {
    if (!fs.existsSync(path.join(root, file))) problems.push(`The share image font is missing: ${file}`);
  }

  console.log(`Checked ${scanned.length} files and ${pairs} pairs of colours.`);
} catch (error) {
  problems.push(`brand.ts could not be read. ${error.message}`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log("The brand kit is in one place, and all its text can be read.");
