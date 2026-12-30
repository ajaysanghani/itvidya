import { LongPageView, longPageMetadata } from "@/components/site/long-page";

export const generateMetadata = () => longPageMetadata("about");

export default function AboutPage() {
  return <LongPageView page="about" />;
}
