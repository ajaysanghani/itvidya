/** Opens Razorpay's payment window. Its script is only loaded when someone is about to pay. */

export interface Receipt {
  payment: string;
  signature: string;
}

interface RazorpayAnswer {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayWindow {
  open(): void;
  on(event: "payment.failed", handler: () => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayWindow;
  }
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
let loading: Promise<void> | undefined;

function load(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error("The payment window could not be loaded."));
    };
    document.head.append(script);
  });
  return loading;
}

interface PayOptions {
  key: string;
  order: string;
  paise: number;
  name: string;
  description: string;
  color: string;
  person: { name: string; email: string };
}

/** Answers with the receipt once Razorpay says that the payment went through, or null if the window was closed. */
export async function pay({ key, order, paise, name, description, color, person }: PayOptions): Promise<Receipt | null> {
  await load();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("The payment window could not be loaded.");
  return new Promise((resolve) => {
    new Razorpay({
      key,
      order_id: order,
      amount: paise,
      currency: "INR",
      name,
      description,
      prefill: person,
      theme: { color },
      handler: (answer: RazorpayAnswer) => resolve({ payment: answer.razorpay_payment_id, signature: answer.razorpay_signature }),
      modal: { confirm_close: true, ondismiss: () => resolve(null) },
    }).open();
  });
}
