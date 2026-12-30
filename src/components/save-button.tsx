"use client";

import { Bookmark } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useErrorText } from "@/components/forms/fields";
import { useText } from "@/i18n/client";
import { saveArticle } from "@/server/actions/learning";

export function SaveButton({ slug, saved: before }: { slug: string; saved: boolean }) {
  const { saving } = useText();
  const say = useErrorText();
  const [saved, setSaved] = useState(before);
  const [shown, show] = useOptimistic(saved);
  const [, start] = useTransition();
  const toggle = () =>
    start(async () => {
      show(!shown);
      const result = await saveArticle(slug).catch(() => ({ ok: false, error: "failed" }) as const);
      if (result.ok) setSaved(result.data!.saved);
      else toast.error(say(result.error));
    });
  return (
    <Button look="outline" size="small" onClick={toggle} aria-pressed={shown}>
      <Bookmark aria-hidden="true" fill={shown ? "currentColor" : "none"} />
      {shown ? saving.saved : saving.save}
    </Button>
  );
}
