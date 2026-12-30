import type { Metadata } from "next";
import { KeepNext, LoginForm } from "@/components/account/auth-forms";
import { AuthPage } from "@/components/account/auth-page";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const { login } = await getText();
  return { title: login.title, robots: { index: false, follow: true } };
}

export default async function LoginPage() {
  const { login } = await getText();
  const lang = await currentLang();
  return (
    <AuthPage
      title={login.title}
      lead={
        <p>
          {login.noAccount}{" "}
          <KeepNext href={localPath(lang, "/register")} className="link text-indigo">
            {login.register}
          </KeepNext>
        </p>
      }
    >
      <LoginForm submit={login.submit} forgot={login.forgot} />
    </AuthPage>
  );
}
