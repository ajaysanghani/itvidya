import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="px-(--gutter) py-16 lg:py-24">
      <h1 className="text-title-l">There is nothing here</h1>
      <p className="mt-4 max-w-[38rem] text-lead text-ink-soft">The address may be wrong, or what was here has been deleted.</p>
      <Button asChild className="mt-8">
        <Link href="/">Go to the start page</Link>
      </Button>
    </main>
  );
}
