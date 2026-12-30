"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FieldError, useErrorText } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang, useText } from "@/i18n/client";
import { price } from "@/lib/format";
import { checkCoupon, enrol, payInTest, paymentState } from "@/server/actions/learning";
import { pay, type Receipt } from "./razorpay";

interface CheckoutProps {
  programme: { slug: string; name: string; price: number };
  /** What the payment window shows. */
  seller: { name: string; color: string };
  person: { name: string; email: string };
  mode: "razorpay" | "test" | "free" | "off";
}

interface Quote {
  price: number;
  discount: number;
  total: number;
  coupon: string;
}

type Step =
  | { at: "order"; problem?: string }
  | { at: "working" }
  /** Only on a developer's computer: two buttons instead of Razorpay's window. */
  | { at: "test"; order: string; total: number }
  | { at: "confirming"; order: string; receipt?: Receipt };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Checkout({ programme, seller, person, mode }: CheckoutProps) {
  const { checkout, errors } = useText();
  const { lang, path } = useLang();
  const say = useErrorText();
  const id = useId();
  const full: Quote = { price: programme.price, discount: 0, total: mode === "free" ? 0 : programme.price, coupon: "" };
  const [quote, setQuote] = useState<Quote>(full);
  const [code, setCode] = useState("");
  const [couponProblem, setCouponProblem] = useState<string>();
  const [checking, setChecking] = useState(false);
  const [step, setStep] = useState<Step>({ at: "order" });
  const alert = useRef<HTMLDivElement>(null);
  const busy = step.at === "working";
  const paid = programme.price > 0 && mode !== "free";

  useEffect(() => {
    if (step.at === "order" && step.problem) alert.current?.focus();
  }, [step]);

  const enter = () => window.location.assign(path(`/learn/${programme.slug}/1`));

  const applyCoupon = async () => {
    setCouponProblem(undefined);
    if (!code.trim()) return setQuote(full);
    setChecking(true);
    const result = await checkCoupon(programme.slug, code, lang).catch(() => ({ ok: false, error: "failed" }) as const);
    setChecking(false);
    if (result.ok) setQuote(result.data!);
    else {
      setQuote(full);
      setCouponProblem(say(result.error));
    }
  };

  const confirm = async (order: string, receipt?: Receipt) => {
    setStep({ at: "confirming", order, receipt });
    // The programme opens when Razorpay's own message has reached our server, so we ask until it has.
    for (let i = 0; i < 40; i++) {
      const result = await paymentState(order, receipt).catch(() => undefined);
      if (result?.ok && result.data?.state === "open") return enter();
      if (result?.ok && result.data?.state === "failed") return setStep({ at: "order", problem: checkout.failed });
      if (result && !result.ok) return setStep({ at: "order", problem: say(result.error) });
      await wait(Math.min(1500 + i * 500, 6000));
    }
  };

  const start = async () => {
    if (busy) return;
    setStep({ at: "working" });
    try {
      const result = await enrol(programme.slug, quote.coupon, lang);
      if (!result.ok) return setStep({ at: "order", problem: say(result.error) });
      const answer = result.data!;
      if (answer.state === "open") return enter();
      if (answer.order.gateway === "Test") return setStep({ at: "test", order: answer.order.id, total: answer.quote.total });
      const receipt = await pay({
        key: answer.order.key,
        order: answer.order.id,
        paise: Math.round(answer.quote.total * 100),
        name: seller.name,
        description: programme.name,
        color: seller.color,
        person,
      });
      if (receipt) await confirm(answer.order.id, receipt);
      else setStep({ at: "order" });
    } catch {
      setStep({ at: "order", problem: errors.failed });
    }
  };

  const testPayment = async (order: string, total: number, succeeds: boolean) => {
    setStep({ at: "working" });
    await payInTest(order, total, succeeds);
    await confirm(order);
  };

  if (step.at === "confirming") {
    return (
      <div role="status" className="border bg-paper p-6 sm:p-8">
        <h2 className="text-title-m">{checkout.confirming}</h2>
        <p className="mt-3">{checkout.confirmingBody}</p>
      </div>
    );
  }

  if (step.at === "test") {
    return (
      <div className="border bg-paper p-6 sm:p-8">
        <h2 className="text-title-m">{checkout.pay(price(step.total, lang))}</h2>
        <p className="mt-3 rounded-brand bg-indigo-wash px-4 py-3">{checkout.test}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => void testPayment(step.order, step.total, true)}>{checkout.testPay}</Button>
          <Button look="outline" onClick={() => void testPayment(step.order, step.total, false)}>
            {checkout.testFail}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="border bg-paper p-6 sm:p-8">
      <h2 className="text-title-m">{checkout.summary}</h2>
      <dl className="mt-5 space-y-2">
        <div className="flex justify-between gap-4">
          <dt>{programme.name}</dt>
          <dd>{price(programme.price, lang)}</dd>
        </div>
        {quote.discount > 0 && (
          <div className="flex justify-between gap-4 text-leaf">
            <dt>
              {checkout.discount}, {quote.coupon}
            </dt>
            <dd>−{price(quote.discount, lang)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 border-t pt-3 font-heading text-title-s">
          <dt>{checkout.total}</dt>
          <dd aria-live="polite">{price(quote.total, lang)}</dd>
        </div>
      </dl>

      {paid && (
        <form
          className="mt-6 border-t pt-5"
          onSubmit={(event) => {
            event.preventDefault();
            void applyCoupon();
          }}
        >
          <label htmlFor={id} className="font-semibold">
            {checkout.coupon}
          </label>
          <div className="mt-1.5 flex gap-2">
            <Input
              id={id}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={couponProblem ? true : undefined}
              aria-describedby={couponProblem ? `${id}-error` : undefined}
              className="uppercase"
            />
            <Button type="submit" look="outline" size="small" className="min-h-12 px-5 text-body" aria-disabled={checking}>
              {checkout.apply}
            </Button>
          </div>
          <FieldError id={`${id}-error`}>{couponProblem}</FieldError>
          {quote.coupon && !couponProblem && (
            <p role="status" className="mt-1.5 text-note font-semibold text-leaf">
              {checkout.couponApplied(quote.coupon)}
            </p>
          )}
        </form>
      )}

      {step.at === "order" && step.problem && (
        <div ref={alert} tabIndex={-1} role="alert" className="mt-6 rounded-brand border border-madder/40 bg-madder-wash px-4 py-3">
          {step.problem}
        </div>
      )}

      <Button size="large" className="mt-7 w-full" onClick={() => void start()} aria-disabled={busy}>
        {quote.total > 0 ? checkout.pay(price(quote.total, lang)) : checkout.enrolFree}
      </Button>
      {paid && <p className="mt-4 text-note text-ink-soft">{mode === "test" ? checkout.test : checkout.secure}</p>}
    </div>
  );
}
