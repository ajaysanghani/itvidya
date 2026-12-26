import { PageFrame } from "@/components/page-frame";
import { Text } from "@/components/text";
import { source } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: source.heading, description: source.description, path: "/source" });

export default function SourcePage() {
  return (
    <PageFrame>
      <div className="plain">
        <h1 className="question">{source.heading}</h1>
        <div className="reading">
          {source.paragraphs.map((paragraph) => (
            <p key={paragraph}>
              <Text>{paragraph}</Text>
            </p>
          ))}
        </div>
      </div>
    </PageFrame>
  );
}
