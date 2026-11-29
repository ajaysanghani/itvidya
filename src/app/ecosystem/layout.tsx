import { PageFrame } from "@/components/page-frame";

// /ecosystem already shows the ecosystem tagline and introduction, so its footer band is condensed.
export default function EcosystemLayout({ children }: LayoutProps<"/ecosystem">) {
  return <PageFrame condensedFooter>{children}</PageFrame>;
}
