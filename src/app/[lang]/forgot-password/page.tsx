import type { Metadata } from "next";
import { ForgotForm } from "@/components/account/auth-forms";
import { AuthPage } from "@/components/account/auth-page";
import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { getText } from "@/i18n";
import { canSendMail } from "@/server/mail";

export async function generateMetadata(): Promise<Metadata> {
  const { forgot } = await getText();
  return { title: forgot.title, robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const { forgot, footer } = await getText();
  const works = canSendMail();
  return (
    <AuthPage title={forgot.title} lead={works ? forgot.lead : forgot.noEmail}>
      {works ? (
        <ForgotForm submit={forgot.submit} sent={forgot.sent} />
      ) : (
        <Button asChild>
          <Link href="/contact">{footer.contact}</Link>
        </Button>
      )}
    </AuthPage>
  );
}
