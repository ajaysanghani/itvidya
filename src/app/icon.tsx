import { renderIcon } from "@/lib/images";

export const dynamic = "force-static";
export const size = { width: 96, height: 96 };
export const contentType = "image/png";

export default function Icon() {
  return renderIcon(size.width);
}
