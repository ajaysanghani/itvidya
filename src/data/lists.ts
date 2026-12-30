/** The choices that columns offer. Forms in the browser use them too, so this file imports nothing. */
export const LANGUAGES = ["English", "Hindi", "Gujarati"] as const;
export const PILLARS = ["Inner Awareness & Transformation", "Integral Thinking", "Conscious Living & Relationships"] as const;
export const PUBLISHING = ["Draft", "Published", "Archived"] as const;
export const KNOWLEDGE_KINDS = [
  "Scientific finding",
  "Philosophical interpretation",
  "Practical method",
  "Personal experience",
] as const;
export const ROLES = ["Learner", "Contributor", "Facilitator", "Administrator"] as const;
export const APPLICATION_STATUSES = ["New", "In review", "Accepted", "On hold", "Declined"] as const;
export const PEOPLE = [
  "Student or young adult",
  "Working professional",
  "Entrepreneur or business leader",
  "Parent or family member",
  "Teacher or educator",
  "Mentor or facilitator",
  "Senior citizen",
] as const;

export const CONTACT_TOPICS = ["A question about learning", "My programme or payment", "A mistake in the content", "Working together", "Something else"] as const;

export type Pillar = (typeof PILLARS)[number];
export type KnowledgeKind = (typeof KNOWLEDGE_KINDS)[number];
export type Role = (typeof ROLES)[number];
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
