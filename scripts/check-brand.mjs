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
  const { brand, levelColors } = await load("brand");

  let pairs = 0;
  const pair = (what, text, background) => {
    pairs += 1;
    const ratio = contrast(text, background);
    if (ratio < 4.5) problems.push(`${what} is hard to read: ${text} on ${background} is ${ratio.toFixed(1)} to 1, and it needs 4.5.`);
  };
  for (const level of [0, 1, 2, 3, 4, 5]) {
    const { background, text, softText } = levelColors(level);
    const where = level === 0 ? "the light page" : `level ${level}`;
    pair(`Text on ${where}`, text, background);
    // Quieter text appears on the light pages, on level pages with a source passage, and in the footer (level 4).
    pair(`Quieter text on ${where}`, softText, background);
  }
  pair("The text of a button under the pointer", levelColors(0).background, brand.colors.deep);
  pair("A link in the shared footer band's colour", brand.colors.deep, levelColors(0).background);

  const { onLight, onDark, favicon } = brand.logo;
  for (const file of [onLight, onDark, favicon]) {
    if (file && !fs.existsSync(path.join(root, "public", file))) problems.push(`brand.ts names ${file}, but public${file} does not exist.`);
  }
  if (Boolean(onLight) !== Boolean(onDark)) problems.push("The logo needs both versions: onLight and onDark in brand.ts.");
  if (!fs.existsSync(path.join(root, brand.fonts.shareImage))) problems.push(`The share image font is missing: ${brand.fonts.shareImage}`);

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
