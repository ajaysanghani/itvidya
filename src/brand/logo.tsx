import { brand } from "./brand";

/** The logo from public/brand/. A plain <img>: it is a small drawing and needs no resizing. */
export function Logo({ on = "light", tagline = false, className }: { on?: "light" | "dark"; tagline?: boolean; className?: string }) {
  const { onLight, onDark, withTaglineOnLight, withTaglineOnDark } = brand.logo;
  const file = tagline ? (on === "dark" ? withTaglineOnDark : withTaglineOnLight) : on === "dark" ? onDark : onLight;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={file.src} width={file.width} height={file.height} alt={tagline ? `${brand.name}: ${brand.tagline}` : brand.name} className={className} />
  );
}
