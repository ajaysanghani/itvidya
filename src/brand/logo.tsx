import { brand } from "./brand";

/** The logo: a file from public/brand/ when brand.ts names one, otherwise the name as text. */
export function Logo({ on = "light" }: { on?: "light" | "dark" }) {
  const file = on === "dark" ? brand.logo.onDark : brand.logo.onLight;
  if (file) {
    // A plain <img>: the file's size and format are not known in advance, and it needs no resizing.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={file} alt={`${brand.name}: ${brand.tagline}`} className="logo-file" />;
  }
  return (
    <span className="logo-text">
      {brand.name} <span className="logo-tagline">{brand.tagline}</span>
    </span>
  );
}
