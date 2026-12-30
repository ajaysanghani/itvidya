import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { brand } from "@/brand/brand";
import { Checkout } from "@/components/checkout/checkout";
import { pillarCloth } from "@/components/cloths";
import { Link } from "@/components/link";
import { PageFrame } from "@/components/site/page-frame";
import { Waiting } from "@/components/site/waiting";
import { ClothStrip } from "@/components/strip";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { findProgramme } from "@/server/catalogue";
import { findEnrolment, isOpen } from "@/server/enrolments";
import { paymentMode } from "@/server/payments/gateway";
import { requireMember } from "@/server/session";

type Props = PageProps<"/[lang]/checkout/[programme]">;

export async function generateMetadata(): Promise<Metadata> {
  const { checkout } = await getText();
  return { title: checkout.title, robots: { index: false } };
}

export default function CheckoutPage({ params }: Props) {
  return (
    <PageFrame>
      <Suspense fallback={<Waiting />}>
        <Order params={params} />
      </Suspense>
    </PageFrame>
  );
}

async function Order({ params }: Pick<Props, "params">) {
  const { programme: slug } = await params;
  const lang = await currentLang();
  const member = await requireMember(lang, localPath(lang, `/checkout/${slug}`));
  const programme = await findProgramme(lang, slug);
  if (!programme) notFound();
  if (isOpen(await findEnrolment(member.id, slug))) redirect(localPath(lang, `/learn/${slug}`));
  if (!programme.open) redirect(localPath(lang, `/programmes/${slug}`));
  const { checkout, programme: words } = await getText();
  const mode = paymentMode();

  return (
    <div className="wrap grid gap-x-16 gap-y-10 pt-10 pb-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:pt-16 lg:pb-32">
      <div>
        <h1 className="text-title-l">
          {checkout.title}: {programme.name}
        </h1>
        <p className="mt-4 max-w-[34rem] text-lead text-ink-soft">{programme.summary}</p>
        <ClothStrip days={programme.days.length} cloth={pillarCloth[programme.pillar]} className="mt-8" />
        <ul className="mt-6 space-y-1.5">
          <li>
            {words.days(programme.days.length)}. {words.minutesADay(programme.minutes)}.
          </li>
          <li>{words.pace}</li>
          <li>
            <Link href={`/programmes/${slug}`} className="link text-indigo">
              {words.curriculum}
            </Link>
          </li>
          {programme.price > 0 && (
            <li>
              <Link href="/refunds" className="link text-indigo">
                {checkout.refunds}
              </Link>
            </li>
          )}
        </ul>
      </div>
      {programme.price > 0 && mode === "off" ? (
        <p className="self-start border bg-paper p-6 text-lead">{checkout.off}</p>
      ) : (
        <Checkout
          programme={{ slug, name: programme.name, price: programme.price }}
          seller={{ name: brand.name, color: brand.colors.indigo }}
          person={{ name: member.name, email: member.email }}
          mode={mode}
        />
      )}
    </div>
  );
}
