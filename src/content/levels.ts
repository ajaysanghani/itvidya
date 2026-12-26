/**
 * The five levels, from the outside in. Edit any words here and the home page, the level's own page
 * and its share image follow. Hindi inside a text is recognised and marked as Hindi automatically.
 */

export interface LevelContent {
  slug: string;
  word: string;
  /** The pair of activities, in Hindi. Shown as it is, never translated or defined. */
  pair: string;
  question: string;
  questionHindi: string;
  notice: string;
  sevenDays: string;
  askSomeone: string;
  grows: string;
  /** Shown only when filled in. Paragraphs are separate strings. */
  longRead?: { title: string; author: string; paragraphs: string[] };
  /** Shown only when filled in: a passage in Hindi from the original text. */
  sourcePassage?: { text: string; book: string; page: string };
}

export const levels: LevelContent[] = [
  {
    slug: "taste",
    word: "Taste",
    pair: "चयन–आस्वादन",
    question: "What do you keep reaching for, and how long does the taste last?",
    questionHindi: "आप बार-बार किसकी ओर लौटते हैं, और उसका स्वाद कितनी देर टिकता है?",
    notice:
      "The phone, the snack, the praise, the next plan. We choose all day, and mostly we choose the same few things again. The taste is real, and it fades. What are you looking for that would last?",
    sevenDays:
      "Each night, write down three things you chose that day. Beside each, note how long the good feeling stayed: minutes, hours, or still here. On the seventh night, read the whole list once, slowly.",
    askSomeone: "What do you see me going back to, again and again?",
    grows: "curiosity, empathy",
  },
  {
    slug: "judgement",
    word: "Judgement",
    pair: "विश्लेषण–तुलन",
    question: "When you decide, what is on the scale: what is pleasant, what pays, or what is just?",
    questionHindi: "जब आप कुछ तय करते हैं, तो तराज़ू पर क्या होता है: प्रिय, लाभ या न्याय?",
    notice:
      "We compare before every choice, usually without seeing what we compare by. Change the measure and the same choice looks different. Think of the last price you bargained over, or the last time you raised your voice. Which measure were you using?",
    sevenDays:
      "Once a day, catch a decision before you make it and name the measure you are using. Then weigh it again by what is fair to everyone it touches. You need not change the decision. Just see whether it changes.",
    askSomeone: "When was I last unfair to you and did not notice?",
    grows: "intellectual integrity",
  },
  {
    slug: "vision",
    word: "Vision",
    pair: "चित्रण–चिंतन",
    question: "Who painted the picture of the good life you are chasing?",
    questionHindi: "जिस अच्छे जीवन के पीछे आप भाग रहे हैं, उसकी तस्वीर किसने बनाई?",
    notice:
      "Before we work for something, we picture it: the house, the title, the kind of parent we will be. Much of that picture was painted by others, by family, films and the feed. Some of it may truly be yours. Which part?",
    sevenDays:
      "Describe your good life in seven lines. Each day, take one line and ask where it came from. At the end, keep only the lines you would still choose if nobody were watching.",
    askSomeone: "What does a good life look like to you? Listen to the end before you speak.",
    grows: "creativity, systems thinking",
  },
  {
    slug: "agency",
    word: "Agency",
    pair: "संकल्प–बोध",
    question: "What have you resolved that stays when your mood changes?",
    questionHindi: "आपका कौन-सा संकल्प मूड बदलने पर भी नहीं बदलता?",
    notice:
      "A wish comes and goes with the day. A resolve rests on something you have understood, so it needs no pushing. Most promises we break were only wishes. What have you seen clearly enough to stand on?",
    sevenDays:
      "Choose one small thing you know is right and have been putting off. Do it every day for seven days and tell nobody. Notice what argues with you, and when it goes quiet.",
    askSomeone: "Which promise of mine do you never have to check?",
    grows: "collaboration, resilience",
  },
  {
    slug: "wisdom",
    word: "Wisdom",
    pair: "प्रमाण–अनुभव",
    question: "Take away everything you were told. What do you still know?",
    questionHindi: "जो कुछ आपको बताया गया है, उसे हटा दीजिए। फिर भी आप क्या जानते हैं?",
    notice:
      "Books, teachers, machines and this website can all tell you things. Being told is not knowing. A few things you have checked so fully in your own living that nobody could talk you out of them. They may be very few. They are yours.",
    sevenDays:
      "Sit with a blank page for ten minutes a day. Write only what you know first-hand about being human. Cross out whatever you have only heard or believed. Keep what remains.",
    askSomeone: "What do you know that nobody taught you?",
    grows: "integrity",
  },
];
