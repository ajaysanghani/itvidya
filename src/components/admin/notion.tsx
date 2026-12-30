import type { ReactNode } from "react";

/** Opens the row in Notion. On a developer's computer there is no Notion, and so no link. */
export function EditInNotion({ link, children = "Open in Notion" }: { link: string; children?: ReactNode }) {
  if (!link) return null;
  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className="link">
      {children}
    </a>
  );
}

/**
 * A text with pictures or files that were added in Notion itself. Saving it from here could break
 * them, so it is only shown.
 */
export function LockedText({ link, children }: { link: string; children: ReactNode }) {
  return (
    <div className="mb-8 rounded-brand border">
      <p className="border-b bg-indigo-wash px-5 py-3.5 text-note">
        This text holds pictures or files that were added in Notion. So that they stay in their place, the text can only be changed there.{" "}
        <EditInNotion link={link}>Edit the text in Notion</EditInNotion>
      </p>
      <div className="max-h-[32rem] overflow-y-auto px-5 py-5" tabIndex={0} role="region" aria-label="The text">
        {children}
      </div>
    </div>
  );
}
