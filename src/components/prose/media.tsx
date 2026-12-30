import { Download, ExternalLink } from "lucide-react";
import type { MediaKind } from "@/lib/markdown";

/** The player address for a YouTube or Vimeo link. No cookies are set until someone presses play. */
export function playerUrl(url: string): string | undefined {
  try {
    const { hostname, pathname, searchParams } = new URL(url);
    const host = hostname.replace(/^www\.|^m\./, "");
    const id =
      host === "youtu.be"
        ? pathname.slice(1)
        : host === "youtube.com" || host === "youtube-nocookie.com"
          ? (searchParams.get("v") ?? /^\/(?:embed|shorts|live)\/([\w-]+)/.exec(pathname)?.[1])
          : undefined;
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
    const vimeo = host === "vimeo.com" || host === "player.vimeo.com" ? /(\d{5,})/.exec(pathname)?.[1] : undefined;
    if (vimeo) return `https://player.vimeo.com/video/${vimeo}?dnt=1`;
  } catch {
    // Not a full address, so it cannot be a video on another site.
  }
  return undefined;
}

const nameOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** A picture, video, recording or file inside a text. */
export function Media({ kind, url, caption, title }: { kind: MediaKind; url: string; caption: string; title?: string }) {
  const player = kind === "video" || kind === "embed" ? playerUrl(url) : undefined;
  const note = caption && <figcaption className="mt-2 text-note text-ink-soft">{caption}</figcaption>;

  if (player) {
    return (
      <figure>
        <iframe
          src={player}
          title={title || caption || "Video"}
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="aspect-video w-full bg-ink"
        />
        {note}
      </figure>
    );
  }
  if (kind === "image") {
    return (
      <figure>
        {/* The size of a picture from Notion is not known in advance. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={caption} loading="lazy" decoding="async" className="w-full" />
        {note}
      </figure>
    );
  }
  if (kind === "video") {
    return (
      <figure>
        <video src={url} controls preload="metadata" className="w-full bg-ink" />
        {note}
      </figure>
    );
  }
  if (kind === "audio") {
    return (
      <figure>
        <audio src={url} controls preload="metadata" className="w-full" />
        {note}
      </figure>
    );
  }
  const file = kind === "pdf" || kind === "file";
  return (
    <p>
      <a href={url} className="inline-flex items-center gap-2" {...(file ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
        {file ? <Download className="size-5" aria-hidden="true" /> : <ExternalLink className="size-5" aria-hidden="true" />}
        {caption || nameOf(url)}
      </a>
    </p>
  );
}
