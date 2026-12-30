import "server-only";
import { randomBytes } from "node:crypto";
import { dataMode } from "@/data";
import { same, sign } from "../crypto";
import { keyFor } from "../secrets";

/**
 * Talks to Razorpay. Without keys, a developer's computer uses a test gateway that moves no money but
 * goes the same way: an order, and then a signed message to our webhook. It does not exist on Vercel.
 */

/**
 * - "razorpay": real or test keys of Razorpay are set.
 * - "test": the built-in test gateway, only for development.
 * - "free": every programme can be taken without paying (PAYMENTS=free).
 * - "off": free programmes can be taken, paid ones cannot yet.
 */
export type PaymentMode = "razorpay" | "test" | "free" | "off";

function keys() {
  const id = process.env.RAZORPAY_KEY_ID?.trim();
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const webhook = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  return id && secret && webhook ? { id, secret, webhook } : null;
}

export function paymentMode(): PaymentMode {
  const wish = process.env.PAYMENTS?.trim().toLowerCase();
  if (wish === "free" || wish === "off") return wish;
  if (keys()) return "razorpay";
  return dataMode() === "local" ? "test" : "off";
}

export interface Order {
  id: string;
  gateway: "Razorpay" | "Test";
  /** The public key that the payment window needs. */
  key: string;
}

export const toPaise = (rupees: number) => Math.round(rupees * 100);

async function razorpay<T>(method: "GET" | "POST", path: string, body?: object): Promise<T> {
  const access = keys();
  if (!access) throw new Error("Razorpay is not set up.");
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`${access.id}:${access.secret}`).toString("base64")}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    const detail = (await response.json().catch(() => ({}))) as { error?: { code?: string; description?: string } };
    throw new Error(`Razorpay answered ${response.status}: ${detail.error?.description ?? detail.error?.code ?? "no reason given"}`);
  }
  return (await response.json()) as T;
}

export async function createOrder(rupees: number, receipt: string, notes: Record<string, string>): Promise<Order> {
  if (paymentMode() === "test") return { id: `order_test_${randomBytes(8).toString("hex")}`, gateway: "Test", key: "" };
  const order = await razorpay<{ id: string }>("POST", "orders", {
    amount: toPaise(rupees),
    currency: "INR",
    receipt: receipt.slice(0, 40),
    notes,
    // Take the money at once, whatever the setting on the dashboard is.
    payment: { capture: "automatic", capture_options: { automatic_expiry_period: 12, manual_expiry_period: 7200, refund_speed: "optimum" } },
  });
  return { id: order.id, gateway: "Razorpay", key: keys()!.id };
}

export interface GatewayPayment {
  id: string;
  order_id: string | null;
  /** In paise. */
  amount: number;
  currency: string;
  status: string;
  amount_refunded?: number;
}

/** Asks Razorpay itself whether an order was paid. Used when the webhook is late. */
export async function findCaptured(orderId: string): Promise<GatewayPayment | null> {
  if (paymentMode() !== "razorpay") return null;
  const { items } = await razorpay<{ items: GatewayPayment[] }>("GET", `orders/${encodeURIComponent(orderId)}/payments`);
  return items.find((payment) => payment.status === "captured") ?? null;
}

const webhookSecret = () => (paymentMode() === "test" ? keyFor("APP_SECRET", "test gateway").toString("hex") : keys()?.webhook);

/** The body must be the exact text that arrived. */
export function isSignedByGateway(body: string, signature: string | null): boolean {
  const secret = webhookSecret();
  return Boolean(secret && signature && same(signature, sign(secret, body, "hex")));
}

/** What the payment window hands to the browser is signed too. A wrong signature means that someone made it up. */
export function isCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean {
  const access = keys();
  return Boolean(access && same(signature, sign(access.secret, `${orderId}|${paymentId}`, "hex")));
}

/** Builds the message that Razorpay would send, for the test gateway and for tests. */
export function testMessage(event: string, payment: GatewayPayment): { body: string; headers: Record<string, string> } {
  if (paymentMode() !== "test") throw new Error("The test gateway is only for development.");
  const body = JSON.stringify({ entity: "event", event, payload: { payment: { entity: { entity: "payment", ...payment } } } });
  return {
    body,
    headers: {
      "Content-Type": "application/json",
      "X-Razorpay-Signature": sign(webhookSecret()!, body, "hex"),
      "X-Razorpay-Event-Id": `evt_test_${randomBytes(8).toString("hex")}`,
    },
  };
}
