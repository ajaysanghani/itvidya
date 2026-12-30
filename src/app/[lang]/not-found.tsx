import { Link } from "@/components/link";
import { PageFrame, PageHeading } from "@/components/site/page-frame";
import { Button } from "@/components/ui/button";
import { getText } from "@/i18n";

export default async function NotFound() {
  const { notFound, cta, nav } = await getText();
  return (
    <PageFrame>
      <PageHeading title={notFound.title} lead={notFound.body}>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/explore">{cta.explore}</Link>
          </Button>
          <Button asChild look="outline">
            <Link href="/articles">{nav.articles}</Link>
          </Button>
        </div>
      </PageHeading>
    </PageFrame>
  );
}
