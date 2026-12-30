import { getText } from "@/i18n";

/** Stands where a private part of a page will be in a moment. It stays invisible for the first moment, so that it does not flicker. */
export async function Waiting() {
  const { loading } = await getText();
  return (
    <div className="wrap grow py-16" role="status">
      <p className="animate-appear text-ink-soft">{loading}…</p>
    </div>
  );
}
