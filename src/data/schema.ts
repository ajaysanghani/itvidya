import {
  checkbox,
  createdTime,
  date,
  defineTable,
  email,
  files,
  multiSelect,
  number,
  relation,
  select,
  text,
  title,
  url,
  type Row,
} from "./fields";
import { APPLICATION_STATUSES, KNOWLEDGE_KINDS, LANGUAGES, PEOPLE, PILLARS, PUBLISHING, ROLES } from "./lists";

export * from "./lists";

/**
 * Every table of the platform. `npm run notion:setup` creates them in Notion and adds any column that
 * is missing, so a new field here is all a change needs. docs/DATABASE.md explains each one.
 *
 * Column names are what the site looks for. If someone renames a column in Notion, the site stops
 * finding it.
 */

export const domains = defineTable("Domains", "Areas of learning. Each one belongs to a pillar. Add a row to add a domain.", {
  name: title("Name"),
  slug: text("Slug"),
  pillar: select("Pillar", PILLARS),
  summary: text("Summary"),
  order: number("Order"),
  status: select("Status", PUBLISHING),
  language: select("Language", LANGUAGES),
});

export const contributors = defineTable("Contributors", "People and teams who write or review the learning content.", {
  name: title("Name"),
  slug: text("Slug"),
  work: text("Work"),
  about: text("About"),
  website: url("Website"),
  photo: files("Photo"),
  order: number("Order"),
  status: select("Status", PUBLISHING),
  language: select("Language", LANGUAGES),
});

export const programmes = defineTable(
  "Programmes",
  "Learning programmes and short challenges. The introduction is the text inside each page. The days are in Modules.",
  {
    name: title("Name"),
    slug: text("Slug"),
    kind: select("Kind", ["Programme", "Challenge"]),
    status: select("Status", PUBLISHING),
    pillar: select("Pillar", PILLARS),
    domains: relation("Domains", "Domains"),
    price: number("Price", "rupee"),
    summary: text("Summary"),
    objectives: text("Objectives"),
    audience: text("Who it is for"),
    contributors: relation("Contributors", "Contributors"),
    reviewedBy: text("Reviewed by"),
    aiDraft: checkbox("Drafted with AI"),
    featured: checkbox("Featured"),
    order: number("Order"),
    language: select("Language", LANGUAGES),
  },
);

export const modules = defineTable(
  "Modules",
  "The days of each programme. The text inside a page has the headings Introduction, Reading, Watch or listen, Real-life example, Reflect, Practise and Journal.",
  {
    name: title("Name"),
    programme: relation("Programme", "Programmes"),
    day: number("Day"),
    slug: text("Slug"),
    status: select("Status", PUBLISHING),
    minutes: number("Minutes"),
    objective: text("Objective"),
    materials: files("Materials"),
  },
);

export const articles = defineTable("Articles", "Articles, videos, audio and downloads for the Articles and Resources page.", {
  name: title("Name"),
  slug: text("Slug"),
  kind: select("Kind", ["Article", "Video", "Audio", "Download"]),
  status: select("Status", PUBLISHING),
  pillar: select("Pillar", PILLARS),
  domains: relation("Domains", "Domains"),
  knowledge: multiSelect("Kinds of knowledge", KNOWLEDGE_KINDS),
  summary: text("Summary"),
  minutes: number("Minutes"),
  link: url("Link"),
  file: files("File"),
  contributors: relation("Contributors", "Contributors"),
  reviewedBy: text("Reviewed by"),
  aiDraft: checkbox("Drafted with AI"),
  publishedOn: date("Published on"),
  featured: checkbox("Featured"),
  language: select("Language", LANGUAGES),
});

export const learners = defineTable("Learners", "Accounts. Change Role to make someone an administrator. Passwords cannot be read here.", {
  name: title("Name"),
  email: email("Email"),
  role: select("Role", ROLES),
  status: select("Status", ["Active", "Suspended"]),
  person: select("I am a", PEOPLE),
  interests: multiSelect("Interests", PILLARS),
  saved: text("Saved resources"),
  password: text("Password (locked)"),
  sessionVersion: number("Session version"),
  failedLogins: number("Failed logins"),
  lockedUntil: date("Locked until"),
  lastSeen: date("Last seen"),
  agreedOn: date("Agreed to terms on"),
  language: select("Language", LANGUAGES),
  joined: createdTime("Joined"),
});

export const enrolments = defineTable("Enrolments", "Who is taking which programme, and the days they have completed.", {
  name: title("Name"),
  key: text("Key"),
  learner: relation("Learner", "Learners"),
  programme: relation("Programme", "Programmes"),
  status: select("Status", ["Awaiting payment", "Active", "Completed", "Cancelled"]),
  how: select("How", ["Free", "Paid", "Coupon", "Given"]),
  completed: text("Completed days"),
  progress: number("Progress", "percent"),
  lastDay: text("Last day opened"),
  enrolledOn: date("Enrolled on"),
  lastActive: date("Last active"),
  completedOn: date("Completed on"),
});

export const payments = defineTable("Payments", "Orders and payments. The site fills this in. Please do not edit it.", {
  order: title("Order"),
  payment: text("Payment"),
  enrolment: relation("Enrolment", "Enrolments"),
  learner: relation("Learner", "Learners"),
  programme: relation("Programme", "Programmes"),
  status: select("Status", ["Created", "Paid", "Failed", "Refunded"]),
  amount: number("Amount", "rupee"),
  fullPrice: number("Full price", "rupee"),
  coupon: text("Coupon"),
  gateway: select("Gateway", ["Razorpay", "Test"]),
  events: text("Events"),
  paidOn: date("Paid on"),
  created: createdTime("Created"),
});

export const coupons = defineTable("Coupons", "Codes that lower the price of a programme.", {
  code: title("Code"),
  kind: select("Kind", ["Percent", "Rupees"]),
  value: number("Value"),
  programme: relation("Only for", "Programmes"),
  active: checkbox("Active"),
  endsOn: date("Ends on"),
  limit: number("Limit"),
  used: number("Used"),
});

export const journal = defineTable(
  "Journal",
  "Learners' private writing, locked with a key that is not in Notion. Nobody can read it here. Please do not edit or delete rows.",
  {
    key: title("Key"),
    owner: text("Owner"),
    entry: text("Entry (locked)"),
  },
);

export const applications = defineTable("Applications", "People who would like to contribute or facilitate.", {
  name: title("Name"),
  kind: select("Kind", ["Contributor", "Facilitator"]),
  status: select("Status", APPLICATION_STATUSES),
  email: email("Email"),
  background: text("Professional background"),
  expertise: text("Areas of expertise"),
  experience: text("Experience"),
  proposal: text("Proposed contribution"),
  website: url("Website or profile"),
  consent: checkbox("May be contacted"),
  notes: text("Notes"),
  received: createdTime("Received"),
});

export const newsletter = defineTable("Newsletter", "People who asked for the newsletter.", {
  email: title("Email"),
  status: select("Status", ["Subscribed", "Unsubscribed"]),
  source: text("Source"),
  language: select("Language", LANGUAGES),
  agreedOn: date("Agreed on"),
});

export const dailyNumbers = defineTable("Daily numbers", "Counts for the analytics page. No personal information is kept here.", {
  name: title("Name"),
  day: date("Day"),
  visits: number("Visits"),
  pageViews: number("Page views"),
  programmeViews: text("Programme views"),
});

/** In the order they are created: a table comes after the tables it points to. */
export const tables = {
  domains,
  contributors,
  programmes,
  modules,
  articles,
  learners,
  enrolments,
  payments,
  coupons,
  journal,
  applications,
  newsletter,
  dailyNumbers,
};

export type TableName = keyof typeof tables;
export type RowOf<Name extends TableName> = Row<(typeof tables)[Name]["fields"]>;

export type Domain = RowOf<"domains">;
export type Contributor = RowOf<"contributors">;
export type Programme = RowOf<"programmes">;
export type Module = RowOf<"modules">;
export type Article = RowOf<"articles">;
export type Learner = RowOf<"learners">;
export type Enrolment = RowOf<"enrolments">;
export type Payment = RowOf<"payments">;
export type Coupon = RowOf<"coupons">;
export type JournalRow = RowOf<"journal">;
export type Application = RowOf<"applications">;
