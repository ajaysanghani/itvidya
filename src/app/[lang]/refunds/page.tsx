import { LongPageView, longPageMetadata } from "@/components/site/long-page";

export const generateMetadata = () => longPageMetadata("refunds");

export default function RefundsPage() {
  return <LongPageView page="refunds" />;
}
