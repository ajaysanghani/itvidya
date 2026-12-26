import type { Level } from "@/brand/brand";
import { levels } from "@/content/levels";
import { renderShareImage, shareImageSize } from "@/lib/images";

export const dynamic = "force-static";
export const dynamicParams = false;
export const alt = "The question of this level";
export const size = shareImageSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return levels.map(({ slug }) => ({ level: slug }));
}

export default async function Image({ params }: { params: Promise<{ level: string }> }) {
  const { level: slug } = await params;
  const index = levels.findIndex((l) => l.slug === slug);
  return renderShareImage({ text: levels[index].question, level: (index + 1) as Level });
}
