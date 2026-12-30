import { after } from "next/server";
import { log } from "@/server/log";
import { confirmPayment, notePaymentFailed, noteRefund, sendReceipt } from "@/server/payments";
import { isSignedByGateway, type GatewayPayment } from "@/server/payments/gateway";

/**
 * Razorpay tells us here what happened to a payment. The signature proves that the message is theirs.
 * Any answer other than 2xx makes them send it again later, so an error here is not lost.
 */
export async function POST(request: Request) {
  const body = await request.text();
  if (!isSignedByGateway(body, request.headers.get("x-razorpay-signature"))) {
    log.warn("webhook.refused");
    return Response.json({ ok: false }, { status: 400 });
  }

  let event = "";
  let payment: GatewayPayment | undefined;
  try {
    const message = JSON.parse(body) as { event?: string; payload?: { payment?: { entity?: GatewayPayment } } };
    event = message.event ?? "";
    payment = message.payload?.payment?.entity;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (!payment) return Response.json({ ok: true });

  const id = `${event} ${request.headers.get("x-razorpay-event-id") ?? ""}`.trim();
  try {
    switch (event) {
      case "payment.captured":
      case "order.paid":
        await confirmPayment(payment, id, (order) => after(() => sendReceipt(order)));
        break;
      case "payment.failed":
        await notePaymentFailed(payment, id);
        break;
      case "refund.created":
      case "refund.processed":
        await noteRefund(payment, id);
        break;
    }
  } catch (error) {
    log.error("webhook.failed", error, { event });
    return Response.json({ ok: false }, { status: 500 });
  }
  return Response.json({ ok: true });
}
