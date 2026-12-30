/** The parts of a day, in the order a learner meets them. */
export const LESSON_PARTS = ["introduction", "reading", "media", "example", "reflect", "practise", "journal"] as const;
export type LessonPart = (typeof LESSON_PARTS)[number];

/** The heading that starts each part. The first name is the one the site writes; the others are also understood. */
export const PART_HEADINGS: Record<LessonPart, readonly string[]> = {
  introduction: ["Introduction"],
  reading: ["Reading", "Reading material"],
  media: ["Watch or listen", "Video", "Audio", "Watch", "Listen"],
  example: ["Real-life example", "Example", "Case study"],
  reflect: ["Reflect", "Reflection", "Reflection questions", "Questions"],
  practise: ["Practise", "Practice", "Practical activity", "Activity"],
  journal: ["Journal", "Personal journal entry", "Journal entry"],
};

export type Lesson = Record<LessonPart, string>;

const partOf = (heading: string): LessonPart | undefined => {
  const name = heading.replace(/[*_:]/g, "").trim().toLowerCase();
  return LESSON_PARTS.find((part) => PART_HEADINGS[part].some((option) => option.toLowerCase() === name));
};

/** Splits a day's text at its headings. Text under a heading we do not know stays with the part before it. */
export function splitLesson(markdown: string): Lesson {
  const lesson = Object.fromEntries(LESSON_PARTS.map((part) => [part, ""])) as Lesson;
  let current: LessonPart = "introduction";
  let fence = "";
  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark && !fence) fence = mark;
    else if (mark && fence && mark.startsWith(fence)) fence = "";
    const heading = !fence && /^#{1,3}\s+(.+?)\s*#*$/.exec(line)?.[1];
    const next = heading ? partOf(heading) : undefined;
    if (next) current = next;
    else lesson[current] += `${line}\n`;
  }
  for (const part of LESSON_PARTS) lesson[part] = lesson[part].trim();
  return lesson;
}

/** The opposite of splitLesson. Empty parts are left out. */
export const joinLesson = (lesson: Lesson): string =>
  LESSON_PARTS.filter((part) => lesson[part].trim())
    .map((part) => `## ${PART_HEADINGS[part][0]}\n${lesson[part].trim()}`)
    .join("\n\n");
