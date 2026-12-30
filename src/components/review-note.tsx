import { Link } from "@/components/link";
import { getText } from "@/i18n";
import { cn } from "@/lib/utils";

/** Says plainly who has checked a text, and whether AI helped to write it. */
export async function ReviewNote({ reviewedBy, aiDraft, className }: { reviewedBy: string; aiDraft: boolean; className?: string }) {
  const { review } = await getText();
  return (
    <div className={cn("border-l-3 border-line-strong pl-5 text-note", className)}>
      <p className="font-semibold">{reviewedBy ? review.by(reviewedBy) : review.none}</p>
      <p className="mt-1">
        {aiDraft && <>{review.aiDraft} </>}
        {review.mistake}{" "}
        <Link href="/contact" className="link">
          {review.tellUs}
        </Link>
      </p>
    </div>
  );
}
