import { brand } from "@/brand/brand";

/**
 * All the words outside the five levels. The name and tagline are in src/brand/brand.ts, and the
 * levels are in levels.ts. A link inside a text is written [like this](https://example.org).
 */

export const site = {
  name: brand.name,
  title: `${brand.name}: ${brand.tagline}`,
  description:
    "Five questions, one a week, for people doing serious inner work. Check everything in your own life.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://itvidya.com").replace(/\/$/, ""),
  locale: "en_IN",
  /** Shown on the Contact page only when a real, monitored address is set. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null,
};

export const menu = [
  { href: "/source", label: "Source" },
  { href: "/contact", label: "Bring your question" },
];

export const footerLinks = [
  { href: "/source", label: "Source" },
  { href: "/contact", label: "Contact" },
];

export const home = {
  headlineHindi: ["जवाब मशीन दे देगी।", "समझना आपको ही है।"],
  headline: "Machines can answer. Only you can understand.",
  invitation: "Five questions, from the outside in. One a week. Check everything in your own life.",
  begin: "Begin with the first question",
  stay: "Stay with this for a week",
  together: "Do this alone, with someone at home, or in a study circle.",
  circle: { href: "/contact?topic=study", label: "Ask about a study circle" },
};

/** The headings on every level page. */
export const levelPage = {
  notice: "Notice",
  sevenDays: "For seven days",
  askSomeone: "Ask someone close",
  grows: "What grows from this",
  next: "One level in:",
  last: { href: "/contact", label: "Bring your question" },
  care: "If a question feels too heavy, put it down and talk to someone you trust.",
};

/**
 * The person who has read and approved the site's words. Write a name here, such as "Ajay Sanghani",
 * and the Source page says "reviewed by" that person. While it is null, the page says "not yet reviewed".
 */
const reviewer: string | null = null;

export const source = {
  heading: "Where this comes from",
  description: "The five levels follow the five faculties of जीवन in मध्यस्थ दर्शन (Madhyasth Darshan), the work of A. Nagraj.",
  paragraphs: [
    "IT Vidya means knowledge for inner transformation. It has nothing to do with information technology.",
    "The five levels follow the five faculties of जीवन in मध्यस्थ दर्शन (Madhyasth Darshan), the work of A. Nagraj: मन, वृत्ति, चित्त, बुद्धि, आत्मा. Pairing them with Taste, Judgement, Vision, Agency and Wisdom is our own reading. The original texts are at [madhyasth.org](https://www.madhyasth.org).",
    "यह प्रस्ताव जाँचने के लिए है। This is a proposal to check, not a belief to accept. Test it in your own life and keep only what holds.",
    "Nobody here asks to be followed. There is no ritual and no fee. This is not therapy. If something heavy comes up, talk to someone you trust or to a professional.",
    reviewer
      ? `These words were drafted with AI help and reviewed by ${reviewer}.`
      : "These words were drafted with AI help and are not yet reviewed.",
    "There are no accounts. What you send through the contact form is kept in our Notion workspace, with the page you sent it from and the page that led you here, and is used only to reply.",
    "© IT Vidya. You may quote short passages with credit.",
  ],
};

export const contact = {
  heading: "Bring your question",
  text: "Write the question you are living with. Replies may take time.",
  privacy: {
    heading: "Your privacy",
    text: "Messages sent through our form are stored in our Notion workspace and used only to reply. With each message we also store the page it was sent from and, if your browser shares it, the page that led you to our site. Please don’t include sensitive personal information. There is more on the [Source](/source) page.",
  },
};

export const notFound = {
  heading: "This page is not here.",
  link: { href: "/", label: "Go to the home page" },
};
