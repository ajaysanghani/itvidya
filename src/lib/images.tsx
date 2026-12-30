import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { brand, type Cloth } from "@/brand/brand";
import { arrange, bounds, knotShape, shapeAt } from "@/brand/knots";

/**
 * Share images and favicons, in the brand's colours, font and logo. Keep the words in English:
 * next/og does not join Hindi letters correctly.
 */

export const shareImageSize = { width: 1200, height: 630 };

const read = (file: string) => fs.readFileSync(path.join(/*turbopackIgnore: true*/ process.cwd(), file));

function Knots({ days, cloth, width, height }: { days: number; cloth: Cloth; width: number; height: number }) {
  const points = arrange(days);
  const box = bounds(points);
  const { knot } = brand.cloths[cloth];
  // One knot alone is drawn large. Several keep the size they have on the site.
  const scale = Math.min(width / box.width, height / box.height, days === 1 ? 3.6 : 1.25);
  return (
    <svg width={box.width * scale} height={box.height * scale} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}>
      {points.map((point, i) => {
        const { ring, dot } = knotShape(shapeAt(i, days));
        return (
          <g key={i} transform={`translate(${point.x} ${point.y})`}>
            <path d={ring} fill={knot} fillRule="evenodd" />
            <path d={dot} fill={knot} />
          </g>
        );
      })}
    </svg>
  );
}

/** A cloth with the logo, a title and as many knots as there are days. */
export function renderShareImage({ title, note, days = 7, cloth = "indigo" }: { title: string; note?: string; days?: number; cloth?: Cloth }) {
  const { ground, text, soft } = brand.cloths[cloth];
  // The light logo is drawn for indigo. On the other cloths the name is set as text.
  const drawn = cloth === "indigo" || cloth === "night";
  const logo = brand.logo.onDark;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "66px 72px",
          background: ground,
          color: text,
          fontFamily: "Heading",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 640, height: "100%" }}>
          {drawn ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`data:image/svg+xml;base64,${read(path.join("public", logo.src)).toString("base64")}`}
              alt=""
              width={(logo.width / logo.height) * 62}
              height={62}
            />
          ) : (
            <span style={{ fontSize: 44 }}>{brand.name}</span>
          )}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: title.length > 42 ? 58 : 72, lineHeight: 1.08, letterSpacing: "-0.012em", textWrap: "balance" }}>{title}</div>
            {note && <div style={{ marginTop: 22, fontSize: 32, lineHeight: 1.35, color: soft }}>{note}</div>}
          </div>
        </div>
        <div style={{ display: "flex", width: 390, justifyContent: "center" }}>
          <Knots days={days} cloth={cloth} width={390} height={480} />
        </div>
      </div>
    ),
    {
      ...shareImageSize,
      fonts: [
        { name: "Heading", data: read(brand.fonts.shareHeading), weight: 500, style: "normal" },
        { name: "Heading", data: read(brand.fonts.shareText), weight: 400, style: "normal" },
      ],
    },
  );
}

/** The favicon: the ring and the dot of the logo, light on indigo, so that it can be seen in light and dark tabs. */
export function renderIcon(size: number) {
  const { ground, text } = brand.cloths.indigo;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: ground }}>
        <svg width={size} height={size} viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="14" fill="none" stroke={text} strokeWidth="3.4" />
          <circle cx="24" cy="24" r="4.8" fill={text} />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
