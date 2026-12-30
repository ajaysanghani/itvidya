import { LongPageView, longPageMetadata } from "@/components/site/long-page";

export const generateMetadata = () => longPageMetadata("privacy");

export default function PrivacyPage() {
  return <LongPageView page="privacy" />;
}
