import { LongPageView, longPageMetadata } from "@/components/site/long-page";

export const generateMetadata = () => longPageMetadata("terms");

export default function TermsPage() {
  return <LongPageView page="terms" />;
}
