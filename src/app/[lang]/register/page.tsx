import type { Metadata } from "next";
import { KeepNext, RegisterForm } from "@/components/account/auth-forms";
import { AuthPage } from "@/components/account/auth-page";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { register } = await getText();
  return pageMetadata({ title: register.title, description: register.lead, path: "/register", lang: await currentLang() });
}

export default async function RegisterPage() {
  const { register } = await getText();
  const lang = await currentLang();
  return (
    <AuthPage
      title={register.title}
      lead={
        <>
          <p>{register.lead}</p>
          <p className="mt-2">
            {register.hasAccount}{" "}
            <KeepNext href={localPath(lang, "/login")} className="link text-indigo">
              {register.login}
            </KeepNext>
          </p>
        </>
      }
    >
      <RegisterForm text={register} />
    </AuthPage>
  );
}
