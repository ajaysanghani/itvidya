import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "@/components/account/auth-forms";
import { AuthPage } from "@/components/account/auth-page";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { getText } from "@/i18n";
import { isResetToken } from "@/server/accounts";

export async function generateMetadata(): Promise<Metadata> {
  const { reset } = await getText();
  // The address holds a secret, so it is not passed on to any other site.
  return { title: reset.title, robots: { index: false }, referrer: "no-referrer" };
}

async function Reset({ searchParams }: { searchParams: PageProps<"/[lang]/reset-password">["searchParams"] }) {
  const { reset } = await getText();
  const { token } = await searchParams;
  if (typeof token === "string" && (await isResetToken(token))) return <ResetForm token={token} submit={reset.submit} />;
  return (
    <div>
      <p className="text-lead">{reset.expired}</p>
      <Button asChild className="mt-6">
        <Link href="/forgot-password">{reset.again}</Link>
      </Button>
    </div>
  );
}

export default async function ResetPasswordPage({ searchParams }: PageProps<"/[lang]/reset-password">) {
  const { reset, loading } = await getText();
  return (
    <AuthPage title={reset.title} forMembersToo>
      <Suspense fallback={<p role="status">{loading}…</p>}>
        <Reset searchParams={searchParams} />
      </Suspense>
    </AuthPage>
  );
}
