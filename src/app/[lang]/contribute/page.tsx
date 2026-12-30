import type { Metadata } from "next";
import { ApplicationPage } from "@/components/site/application-page";
import { currentLang, getText } from "@/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { contribute } = await getText();
  return pageMetadata({ title: contribute.title, description: contribute.lead, path: "/contribute", lang: await currentLang() });
}

export default function ContributePage() {
  return <ApplicationPage kind="Contributor" />;
}
