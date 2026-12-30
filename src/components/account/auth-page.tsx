import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Knots } from "@/components/knots";
import { PageFrame } from "@/components/site/page-frame";
import { acceptsChanges } from "@/data";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { currentMember } from "@/server/session";

/** Someone who is logged in already does not need these pages. */
async function MembersGoOn() {
  if (await currentMember()) redirect(localPath(await currentLang(), "/dashboard"));
  return null;
}

/** The frame of the pages to log in, to register and to choose a password: a form beside a cloth. */
export async function AuthPage({ title, lead, children, forMembersToo }: { title: string; lead?: ReactNode; children: ReactNode; forMembersToo?: boolean }) {
  const { site } = await getText();
  return (
    <PageFrame className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="px-(--gutter) py-12 lg:py-20">
        <div className="mx-auto max-w-[30rem] lg:mr-[max(0px,calc(50%-15rem))]">
          <h1 className="text-title-l">{title}</h1>
          {lead && <div className="mt-3 text-ink-soft">{lead}</div>}
          {!acceptsChanges() && <p className="mt-6 rounded-brand bg-indigo-wash px-4 py-3">{site.readOnly}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="cloth hidden items-center justify-center p-16 lg:flex" data-cloth="indigo" aria-hidden="true">
        <Knots days={7} className="max-w-96" />
      </div>
      {!forMembersToo && (
        <Suspense>
          <MembersGoOn />
        </Suspense>
      )}
    </PageFrame>
  );
}
