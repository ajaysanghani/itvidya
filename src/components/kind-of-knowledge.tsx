import type { KnowledgeKind } from "@/data/lists";
import { cn } from "@/lib/utils";

/** Each kind of knowledge keeps the same colour everywhere: in lessons, in articles and on the home page. */
const swatch: Record<KnowledgeKind, string> = {
  "Scientific finding": "bg-leaf",
  "Philosophical interpretation": "bg-indigo",
  "Practical method": "bg-saffron",
  "Personal experience": "bg-terracotta",
};

export function KindOfKnowledge({ kind, className }: { kind: KnowledgeKind; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-semibold", className)}>
      <span className={cn("size-3 shrink-0", swatch[kind])} aria-hidden="true" />
      {kind}
    </span>
  );
}
