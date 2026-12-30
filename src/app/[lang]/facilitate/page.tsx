import type { Metadata } from "next";
import { ApplicationPage } from "@/components/site/application-page";
import { currentLang, getText } from "@/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { facilitate } = await getText();
  return pageMetadata({ title: facilitate.title, description: facilitate.lead, path: "/facilitate", lang: await currentLang() });
}

export default function FacilitatePage() {
  return <ApplicationPage kind="Facilitator" />;
}
