import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { DeleteForm, PasswordForm, ProfileForm } from "@/components/account/account-forms";
import { PageFrame, PageHeading } from "@/components/site/page-frame";
import { Waiting } from "@/components/site/waiting";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import type { ProfileValues } from "@/lib/schemas";
import { requireMember } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { account } = await getText();
  return { title: account.title, robots: { index: false } };
}

export default async function AccountPage() {
  const { account } = await getText();
  return (
    <PageFrame>
      <PageHeading title={account.title} />
      <Suspense fallback={<Waiting />}>
        <Settings />
      </Suspense>
    </PageFrame>
  );
}

function Part({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-5 py-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <div>
        <h2 className="text-title-m">{title}</h2>
        {note && <p className="mt-2 max-w-96 text-note text-ink-soft">{note}</p>}
      </div>
      <div className="max-w-[32rem]">{children}</div>
    </section>
  );
}

async function Settings() {
  const lang = await currentLang();
  const member = await requireMember(lang, localPath(lang, "/account"));
  const { account } = await getText();
  return (
    <div className="wrap pb-16 lg:pb-24">
      <div className="divide-y border-t">
        <Part title={account.profile} note={member.email}>
          <ProfileForm
            values={{ name: member.name, person: member.person as ProfileValues["person"], interests: member.interests }}
            submit={account.saveProfile}
            saved={account.savedProfile}
          />
        </Part>
        <Part title={account.password}>
          <PasswordForm submit={account.savePassword} saved={account.savedPassword} />
        </Part>
        <Part title={account.delete} note={account.deleteBody}>
          <DeleteForm ask={account.deleteAsk} submit={account.deleteSubmit} />
        </Part>
      </div>
    </div>
  );
}
