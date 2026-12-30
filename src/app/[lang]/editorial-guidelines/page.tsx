import { LongPageView, longPageMetadata } from "@/components/site/long-page";

export const generateMetadata = () => longPageMetadata("editorial-guidelines");

export default function EditorialGuidelinesPage() {
  return <LongPageView page="editorial-guidelines" />;
}
