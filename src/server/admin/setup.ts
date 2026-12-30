import "server-only";
import { dataMode } from "@/data";
import { site } from "@/site";
import { canSendMail } from "../mail";
import { paymentMode } from "../payments/gateway";

/** What is connected and what is not, for the Setup page. It never shows a key, only whether there is one. */
export interface SetupItem {
  name: string;
  state: "ready" | "test" | "missing";
  text: string;
}

const isSet = (name: string) => Boolean(process.env[name]?.trim());

export function readSetup(): SetupItem[] {
  const mode = dataMode();
  const payments = paymentMode();
  const local = mode === "local";
  return [
    mode === "notion"
      ? { name: "Notion", state: "ready", text: "Content, accounts and progress are kept in your Notion tables." }
      : { name: "Notion", state: "test", text: "Not connected. Everything is kept on this computer, in the folder .local." },
    local
      ? { name: "Secrets", state: "test", text: "Made automatically for this computer. The live site needs its own." }
      : { name: "Secrets", state: "ready", text: "Sessions, passwords and journals are locked with your own keys." },
    {
      razorpay: { name: "Payments", state: "ready" as const, text: "Razorpay is connected. A programme opens only after Razorpay has confirmed the payment." },
      test: { name: "Payments", state: "test" as const, text: "A test gateway. It goes the same way as Razorpay, but no money moves." },
      free: { name: "Payments", state: "ready" as const, text: "Switched off by choice. Every programme can be taken for free." },
      off: { name: "Payments", state: "missing" as const, text: "Razorpay is not connected. Free programmes can be taken, paid ones cannot." },
    }[payments],
    isSet("RESEND_API_KEY") && isSet("EMAIL_FROM")
      ? { name: "Email", state: "ready", text: "Welcome messages, receipts and links for new passwords are sent." }
      : canSendMail()
        ? { name: "Email", state: "test", text: "Not connected. Each message is saved in the folder .local/outbox instead." }
        : { name: "Email", state: "missing", text: "Not connected. Nobody can get a link for a new password." },
    isSet("ADMIN_EMAIL")
      ? { name: "Messages to the team", state: "ready", text: "New applications are announced by email." }
      : { name: "Messages to the team", state: "missing", text: "No address is set, so new applications only show here." },
    isSet("NOTION_TOKEN") && isSet("NOTION_LEADS_DATABASE_ID")
      ? { name: "Contact form", state: "ready", text: "Messages are saved in the leads table in Notion." }
      : local
        ? { name: "Contact form", state: "test", text: "Not connected. Each message is saved in the folder .local/outbox instead." }
        : { name: "Contact form", state: "missing", text: "The leads table is not connected, so messages cannot be sent." },
    { name: "Address of the site", state: "ready", text: site.url },
  ];
}
