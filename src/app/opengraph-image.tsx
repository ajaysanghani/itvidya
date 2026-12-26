import { home } from "@/content/site";
import { renderShareImage, shareImageSize } from "@/lib/images";

export const dynamic = "force-static";
export const alt = home.headline;
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderShareImage({ text: home.headline.replace(". ", ".\n"), level: 0 });
}
