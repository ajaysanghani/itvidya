import { Link } from "@/components/link";
import { Button } from "@/components/ui/button";
import { acceptsChanges } from "@/data";
import { currentLang, getText } from "@/i18n";
import { localPath } from "@/i18n/config";
import { price } from "@/lib/format";
import type { ProgrammeInfo } from "@/server/catalogue";
import { findEnrolment, isOpen, progressOf, type Enrolment } from "@/server/enrolments";
import { paymentMode } from "@/server/payments/gateway";
import { currentMember } from "@/server/session";

/** The price, and the one button that fits the reader: enrol, finish paying, or go on learning. */
export async function EnrolBox({ programme }: { programme: ProgrammeInfo }) {
  const member = await currentMember();
  const enrolment = member ? await findEnrolment(member.id, programme.slug) : null;
  return <EnrolBoxView programme={programme} member={Boolean(member)} enrolment={enrolment} />;
}

/** The same box for someone we do not know. It is part of the ready-made page. */
export async function EnrolBoxView({
  programme,
  member = false,
  enrolment = null,
}: {
  programme: ProgrammeInfo;
  member?: boolean;
  enrolment?: Enrolment | null;
}) {
  const { programme: text, learn } = await getText();
  const lang = await currentLang();
  const cost = programme.price ? price(programme.price, lang) : text.free;

  if (isOpen(enrolment)) {
    const progress = progressOf(enrolment!, programme);
    return (
      <div>
        <p className="font-heading text-title-m">{progress.next ? text.dayOf(progress.next, progress.total) : learn.finished.title}</p>
        <Button asChild size="large" className="mt-5 w-full">
          <Link href={progress.next ? `/learn/${programme.slug}/${progress.next}` : `/learn/${programme.slug}`}>{progress.next ? text.continue : text.again}</Link>
        </Button>
      </div>
    );
  }

  const canEnrol = programme.open && acceptsChanges() && (programme.price === 0 || paymentMode() !== "off");
  const checkout = `/checkout/${programme.slug}`;
  return (
    <div>
      <p className="font-heading text-title-l">{cost}</p>
      {canEnrol ? (
        <>
          <Button asChild size="large" className="mt-4 w-full">
            <Link href={member ? checkout : `/register?next=${encodeURIComponent(localPath(lang, checkout))}`}>
              {enrolment?.status === "Awaiting payment" ? text.finishPayment : programme.price ? text.enrolPaid(cost) : text.enrolFree}
            </Link>
          </Button>
          {!member && <p className="mt-3 text-note text-ink-soft">{text.registerFirst}</p>}
        </>
      ) : (
        <p className="mt-4 rounded-brand bg-indigo-wash px-4 py-3 font-semibold">{text.notOpen}</p>
      )}
    </div>
  );
}
