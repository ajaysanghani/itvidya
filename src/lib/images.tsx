import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { brand, levelColors, type Level } from "@/brand/brand";
import { RING_RADII } from "@/components/figure";

/**
 * Share images and favicons, drawn while the site builds, in the brand's colours, font and logo.
 * Keep the words in English: next/og does not join Hindi letters correctly.
 */

export const shareImageSize = { width: 1200, height: 630 };

// The images are finished at build time, so these files need not be packed with the server: hence the ignore comment.
const read = (file: string) => fs.readFileSync(path.join(/*turbopackIgnore: true*/ process.cwd(), file));

/** A file from public/ in the form next/og can draw. */
function embed(file: string) {
  const extension = path.extname(file).slice(1).toLowerCase();
  const type = { svg: "svg+xml", jpg: "jpeg" }[extension] ?? extension;
  return `data:image/${type};base64,${read(path.join("public", file)).toString("base64")}`;
}

/** The rings and the dot, as in the site's figure. */
function rings(level: Level, size: number, color: string) {
  const angle = (-55 * Math.PI) / 180;
  const radius = (RING_RADII[Math.max(level, 1) - 1] ?? 0) * 100;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      {RING_RADII.map((r, i) => {
        const current = level === i + 1;
        return (
          <circle
            key={r}
            cx="50"
            cy="50"
            r={r * 100}
            fill="none"
            stroke={color}
            strokeWidth={current ? 0.5 : 0.25}
            strokeOpacity={current ? 1 : 0.4}
          />
        );
      })}
      <circle cx="50" cy="50" r="2.2" fill={color} fillOpacity={level === 5 ? 1 : 0.4} />
      <circle cx={50 + radius * Math.cos(angle)} cy={50 + radius * Math.sin(angle)} r="1.7" fill={color} />
    </svg>
  );
}

/** `text` may hold line breaks. Without them, its lines are made about equally long. */
export function renderShareImage({ text, level }: { text: string; level: Level }) {
  const { background, text: color } = levelColors(level);
  const logo = level === 3 || level === 4 ? brand.logo.onDark : brand.logo.onLight;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "68px 74px",
          background,
          color,
          fontFamily: "Brand",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 650, height: "100%" }}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={embed(logo)} alt="" height={64} />
          ) : (
            <div style={{ display: "flex", alignItems: "baseline", gap: 18, fontSize: 38 }}>
              <span>{brand.name}</span>
              <span style={{ fontSize: 30 }}>{brand.tagline}</span>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", fontSize: 57, lineHeight: 1.22 }}>
            {text.split("\n").map((line) => (
              <div key={line} style={{ textWrap: "balance" }}>
                {line}
              </div>
            ))}
          </div>
        </div>
        {rings(level, 380, color)}
      </div>
    ),
    { ...shareImageSize, fonts: [{ name: "Brand", data: read(brand.fonts.shareImage), weight: 400, style: "normal" }] },
  );
}

/** The favicon: the file named in brand.ts, or a dot inside a circle until there is one. */
export function renderIcon(size: number) {
  const { deep, clear } = brand.colors;
  return new ImageResponse(
    brand.logo.favicon ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={embed(brand.logo.favicon)} alt="" width={size} height={size} />
    ) : (
      <div style={{ display: "flex", width: "100%", height: "100%", background: deep }}>
        <svg width={size} height={size} viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="14" fill="none" stroke={clear} strokeWidth="3" />
          <circle cx="24" cy="24" r="4.5" fill={clear} />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
