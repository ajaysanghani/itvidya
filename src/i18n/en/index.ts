import { interactive } from "./interactive";

/** Every word of the public site and the learner's pages, in English. Long pages are in content/pages/. */
export const en = {
  ...interactive,

  footer: {
    learn: "Learn",
    takePart: "Take part",
    more: "ITVidya",
    challenges: "Free challenges",
    articles: "Articles and resources",
    contribute: "Become a contributor",
    facilitate: "Become a facilitator",
    guidelines: "Editorial guidelines",
    contact: "Contact",
    privacy: "Privacy",
    terms: "Terms",
    refunds: "Refunds",
    ecosystem: "The SaSarjan ecosystem",
  },

  home: {
    title: "Inner Technology for Human Transformation",
    lead: "Understand Yourself. Transform Within. Think Integrally. Live Meaningfully.",
    clothCaption: "Know Yourself is a cloth of seven days. Choose a knot to see its topic, or",
    clothLink: "see the programme",
    why: {
      title: "School taught us about the world. Who taught us about ourselves?",
      body: [
        "Most of us learn a subject, a trade or a profession. Few of us are shown how to handle a worry, how to hear out someone we disagree with, or how to tell what we want from what we have been told to want.",
        "By inner technology we mean plain methods for this: ways of paying attention, reflecting, listening and deciding that anyone can learn, practise and test in their own life.",
      ],
      link: "What we mean by inner technology",
    },
    pillars: {
      title: "Three foundations",
      lead: "Every programme and article belongs to one of three pillars. Begin wherever your question is.",
    },
    programmes: {
      title: "Five programmes to begin with",
      lead: "Each cloth is as long as its programme. One knot is one day of about twenty minutes.",
      all: "See all programmes and free challenges",
    },
    how: {
      title: "How a day works",
      lead: "This is the second day of Know Yourself. Every day follows the same path, at your own pace.",
      steps: [
        { name: "Read", text: "“If you can notice a thought, you have a little room between you and it.” A short reading of five to eight minutes." },
        { name: "See it in a life", text: "Arjun sends a report at noon and hears nothing. By three his mind has written a whole story." },
        { name: "Reflect", text: "“Is there a thought you have had for years? Whose voice does it sound like?”" },
        { name: "Practise", text: "Ten minutes with paper. Mark each thought: fact, prediction, judgement or replay." },
        { name: "Write", text: "A few lines in your journal. It is locked, and only you can read it." },
      ],
      end: "Then the knot of that day fills in, and the next one is waiting whenever you are.",
    },
    knowledge: {
      title: "We say what kind of knowledge it is",
      lead: "ITVidya belongs to no guru, religion or school of thought. We draw on many, and we mark what each statement rests on, so that you can weigh it for yourself.",
      link: "Read our editorial guidelines",
    },
    contribute: {
      title: "An open place for people who know something worth sharing",
      body: "We invite educators, psychologists, philosophers, neuroscience researchers, behavioural scientists, authors, practitioners, coaches and facilitators to write, review and correct with us.",
      contribute: "Become a contributor",
      facilitate: "Become a facilitator",
    },
    community: {
      title: "Join the ITVidya community",
      body: "An account is free. Take a short challenge first, keep a private journal, and come back to a programme when the time is right.",
      free: "Free to begin with",
    },
    newsletter: {
      title: "A letter now and then",
      body: "New programmes, one idea to try and one question to sit with. No more than twice a month.",
    },
  },

  pillars: {
    "Inner Awareness & Transformation": {
      slug: "inner-awareness",
      question: "What is going on in me?",
      summary: "Notice your thoughts, feelings, beliefs and habits, and learn to work with them.",
    },
    "Integral Thinking": {
      slug: "integral-thinking",
      question: "What is the whole picture?",
      summary: "See parts and wholes, causes and consequences, and more than one side of a question.",
    },
    "Conscious Living & Relationships": {
      slug: "conscious-living",
      question: "How shall we live together?",
      summary: "Bring understanding into family, work, society and our place in nature.",
    },
  },

  knowledge: {
    "Scientific finding": {
      summary: "What studies have observed, with a source and its limits.",
      example: "Naming a feeling is often followed by less activity in a part of the brain that responds to threat.",
    },
    "Philosophical interpretation": {
      summary: "How a thinker or a tradition makes sense of something. Others may see it differently.",
      example: "Jain philosophers hold that any single statement is true only from a certain point of view.",
    },
    "Practical method": {
      summary: "Something to do, which you can test for yourself.",
      example: "Before giving advice, ask: “Would you like ideas, or would you like me to listen?”",
    },
    "Personal experience": {
      summary: "What someone has lived through. It is true for them, and may not be for you.",
      example: "Many people say that their first clear no was followed by days of guilt, and then by relief.",
    },
  },

  programme: {
    days: (n: number) => (n === 1 ? "1 day" : `${n} days`),
    minutes: (n: number) => `${n} minutes`,
    minutesADay: (n: number) => `About ${n} minutes a day`,
    day: (n: number) => `Day ${n}`,
    week: (n: number) => `Week ${n}`,
    dayOf: (n: number, total: number) => `Day ${n} of ${total}`,
    free: "Free",
    challenge: "Challenge",
    programme: "Programme",
    objectives: "What you will practise",
    audience: "Who it is for",
    curriculum: "Day by day",
    readFirst: "Read this day now, without an account",
    previewEnd: (left: number) => (left === 1 ? "One more day is waiting" : `${left} more days are waiting`),
    previewBody: "Enrol to go on, to keep your place and to write in your private journal.",
    previewBack: (programme: string) => `See ${programme}`,
    about: "About this programme",
    by: "Written by",
    examplesNote: "The people in this example are invented, unless a source is named.",
    domains: "Learning domains",
    pace: "There is no deadline. All days are open as soon as you enrol.",
    care: "This is education, not medical or psychological treatment.",
    enrolFree: "Enrol for free",
    enrolPaid: (price: string) => `Enrol for ${price}`,
    continue: "Continue learning",
    again: "Open the programme",
    finishPayment: "Finish your payment",
    registerFirst: "You will be asked to register or log in first.",
    notOpen: "Enrolment opens soon",
    more: "Related programmes",
    articles: (n: number) => (n === 1 ? "1 article" : `${n} articles`),
  },

  review: {
    by: (name: string) => `Reviewed by ${name}`,
    none: "Not yet reviewed by an outside expert",
    aiDraft: "The first draft was written with the help of AI.",
    mistake: "If something is wrong or missing, please tell us.",
    tellUs: "Report a mistake",
  },

  explore: {
    title: "Explore Learning",
    description:
      "Five programmes and three free challenges for inner development, integral thinking and conscious living. Choose by question, time or price.",
    lead: "Choose by the question you have, the time you can give, or the price.",
    all: "Everything",
    free: "Free",
    filter: "Show",
    programmes: "Programmes",
    challenges: "Free challenges",
    challengesLead: "Three to five short days, for trying out how this works.",
    none: "Nothing here yet. Choose another pillar, or look at everything.",
    domains: "Look by learning domain",
  },

  domains: {
    title: "Learning domains",
    lead: "Twenty-two everyday subjects under three pillars. Each one gathers the programmes and articles that belong to it.",
    count: (programmes: number, articles: number) =>
      [
        programmes ? `${programmes} ${programmes === 1 ? "programme" : "programmes"}` : "",
        articles ? `${articles} ${articles === 1 ? "article" : "articles"}` : "",
      ]
        .filter(Boolean)
        .join(", ") || "Coming soon",
    programmes: "Programmes",
    articles: "Articles and resources",
    empty: "We have nothing in this domain yet. If it is a subject you know well, you could write the first piece.",
    other: "Other domains in this pillar",
  },

  articles: {
    title: "Articles and resources",
    lead: "Short reads to think with. Each one names its sources and says what kind of knowledge it offers.",
    kinds: { Article: "Article", Video: "Video", Audio: "Audio", Download: "Download" },
    minutes: (n: number) => `${n} min read`,
    rests: "What this article rests on",
    all: "All articles",
    none: "Nothing here yet. Choose another pillar, or look at everything.",
    related: "Read next",
    programme: "Go further with a programme",
    whatKinds: "What these words mean",
    watch: "Watch the video",
    listen: "Listen",
    download: "Download the file",
    source: "Open the source",
  },

  contributors: {
    title: "Contributors",
    lead: "The people who write, review and correct what you learn here.",
    invite: "This page is short because we are at the beginning. If you have knowledge or experience that others could use, there is room for your name.",
    website: "Website",
    wrote: "Work on ITVidya",
  },

  contribute: {
    title: "Become a contributor",
    lead: "Share what you know with people who can use it. You bring the knowledge. We help you turn it into short daily lessons.",
    look: "What we look for",
    points: [
      "You know your subject through study, practice or both.",
      "You can explain it in simple words, without talking down to anyone.",
      "You are willing to name your sources and to say what is not known.",
      "You respect readers of every faith and of none.",
    ],
    next: "What happens next",
    steps: ["You send this form.", "An editor reads it and writes to you.", "Together we agree on a first piece.", "It is reviewed and published under your name."],
    formTitle: "Tell us about yourself",
  },

  facilitate: {
    title: "Become a facilitator",
    lead: "Some people learn best in a group. Facilitators will guide small groups through a programme, in person or online.",
    look: "What a facilitator does",
    points: [
      "Holds a space in which everyone can speak and nobody has to.",
      "Asks questions more often than they give answers.",
      "Keeps to the programme and leaves their own beliefs at the door.",
      "Knows when someone needs professional help, and says so kindly.",
    ],
    next: "Where we are now",
    steps: [
      "Guided groups are not open yet. We are collecting names first.",
      "You send this form.",
      "When we prepare the first groups, we write to you.",
    ],
    formTitle: "Tell us about yourself",
  },

  contact: {
    title: "Contact",
    lead: "Ask a question, report a mistake or tell us what you would like to learn.",
    aside: "How we handle your message",
    asideBody: "We use your details only to answer you. Your message is kept in a private Notion workspace that our team can read.",
  },

  login: {
    title: "Log in",
    noAccount: "New here?",
    register: "Create a free account",
    forgot: "Forgot your password?",
    submit: "Log in",
  },

  register: {
    title: "Create your free account",
    lead: "You need one to enrol, to keep your place and to write in your private journal.",
    submit: "Create account",
    hasAccount: "Already registered?",
    login: "Log in",
    agreeBefore: "I am 18 or older, or a parent or guardian agrees, and I accept the ",
    terms: "terms",
    and: " and the ",
    privacy: "privacy notice",
    agreeAfter: ".",
    newsletter: "Send me the newsletter, at most twice a month",
  },

  forgot: {
    title: "Reset your password",
    lead: "Enter your email address. If it belongs to an account, we will send you a link that works for one hour.",
    submit: "Send the link",
    sent: "If that address belongs to an account, a link is on its way. Please look in your spam folder too.",
    noEmail: "The site cannot send email yet. Please write to us through the contact page, and we will send you a link.",
  },

  reset: {
    title: "Choose a new password",
    submit: "Save password",
    expired: "This link has expired or has already been used. Please ask for a new one.",
    again: "Ask for a new link",
  },

  dashboard: {
    title: (name: string) => `Welcome, ${name}`,
    lead: "Pick up where you left off.",
    today: "Your next day",
    continue: "Continue learning",
    begin: "Begin day 1",
    progress: (done: number, total: number) => `${done} of ${total} days completed`,
    overall: (percent: number) => `You have completed ${percent}% of the days in your programmes.`,
    enrolled: "Your programmes",
    completed: "Completed",
    completedOn: (date: string) => `Completed on ${date}`,
    recommended: "You might like next",
    saved: "Saved resources",
    savedEmpty: "Nothing saved yet. Use “Save for later” on any article.",
    journal: "From your journal",
    journalEmpty: "Your journal is empty. The first entry can be one line.",
    journalAll: "Open your journal",
    empty: {
      title: "You have not chosen a programme yet",
      body: "A free challenge is a good way to see how this works. It takes three to five short days.",
    },
    allDone: {
      title: "Every programme you chose is complete",
      body: "Read your journal again, or choose what comes next.",
    },
    waiting: "Waiting for payment",
  },

  account: {
    title: "Your account",
    profile: "Profile",
    saveProfile: "Save profile",
    savedProfile: "Your profile is saved.",
    password: "Password",
    savePassword: "Change password",
    savedPassword: "Your password is changed. Other devices have been logged out.",
    delete: "Delete account",
    deleteBody: "This removes your profile, your progress and every journal entry for good. Records of payments are kept as the law requires.",
    deleteAsk: "Type your password to delete your account.",
    deleteSubmit: "Delete my account",
  },

  notFound: {
    title: "There is no page at this address",
    body: "It may have moved when we rebuilt the site.",
  },

  mail: {
    welcome: {
      subject: "Your ITVidya account is ready",
      body: (name: string) => [
        `Hello ${name},`,
        "Your account is ready. A short free challenge is a good place to begin: three to five days, about ten minutes each.",
        "Your journal is private. Entries are locked before they are saved, and our administrators cannot open them.",
      ],
      button: "Explore Learning",
    },
    enrolled: {
      subject: (programme: string) => `You are enrolled in ${programme}`,
      body: (name: string, programme: string) => [
        `Hello ${name},`,
        `${programme} is open for you. One day at a time is a good rhythm, but there is no deadline.`,
      ],
      paid: (amount: string) => `We have received your payment of ${amount}. Thank you.`,
      button: "Begin day 1",
    },
    reset: {
      subject: "Choose a new password for ITVidya",
      body: (name: string) => [
        `Hello ${name},`,
        "Someone asked for a new password for your account. The button below works once, for one hour.",
        "If it was not you, you can ignore this email. Your password stays as it is.",
      ],
      /** When an administrator sends the link, because the person asked for help. */
      help: (name: string) => [
        `Hello ${name},`,
        "Here is the link for a new password that you asked us for. The button below works once, for 24 hours.",
        "If you did not ask for it, you can ignore this email. Your password stays as it is.",
      ],
      button: "Choose a new password",
    },
    application: {
      subject: "We have your application",
      body: (name: string) => [
        `Hello ${name},`,
        "Thank you for offering to take part in ITVidya. An editor will read your application and write to you at this address.",
      ],
    },
  },
};

export type Text = typeof en;
