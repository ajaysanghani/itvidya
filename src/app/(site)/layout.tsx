import { PageFrame } from "@/components/page-frame";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return <PageFrame>{children}</PageFrame>;
}
