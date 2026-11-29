import { PageFrame } from "@/components/page-frame";

// Outside the (site) route group on purpose: inside it, Next would change the URLs of the
// per-resource Open Graph images.
export default function KnowledgeLayout({ children }: LayoutProps<"/knowledge">) {
  return <PageFrame>{children}</PageFrame>;
}
