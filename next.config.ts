import type { NextConfig } from "next";
import { brand } from "./src/brand/brand";
import { defaultLang, openLanguages } from "./src/i18n/config";

/** Addresses of earlier versions of the site, and the page that comes closest today. */
const moved: Record<string, string> = {
  "/taste": "/domains/self-awareness",
  "/judgement": "/domains/critical-thinking",
  "/vision": "/domains/systems-thinking",
  "/agency": "/domains/habits-and-change",
  "/wisdom": "/domains/purpose-and-meaning",
  "/source": "/about",
  "/principles": "/editorial-guidelines",
  "/journeys": "/explore",
  "/journeys/:path*": "/explore",
  "/knowledge": "/articles",
  "/knowledge/:slug": "/articles/:slug",
};

/** Everything that is not a page in some language. */
const outside = ["admin", "api", "share", "_next", "_vercel", ...openLanguages].join("|");

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://api.razorpay.com\" \"https://checkout.razorpay.com\")" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Pages are built ahead of time, so their small inline scripts cannot carry a one-time code.
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://checkout.razorpay.com https://cdn.razorpay.com`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "media-src 'self' blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com https://checkout.razorpay.com",
      "frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://api.razorpay.com https://checkout.razorpay.com",
      "frame-ancestors 'none'",
      "form-action 'self' https://api.razorpay.com",
      "base-uri 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  trailingSlash: false,
  poweredByHeader: false,
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  // In development, Next.js would print what each form sends: passwords and journal entries too.
  logging: { serverFunctions: false },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // These are read from files while the site runs, so the server needs to have them.
  outputFileTracingIncludes: {
    // The launch content.
    "/**": ["./content/**/*"],
    // The font and the logo of the share images. Without them, every share image is an error.
    "/share/**": [brand.fonts.shareHeading, brand.fonts.shareText, `public${brand.logo.withTaglineOnDark.src}`].map((file) => `./${file}`),
  },
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },

  async headers() {
    return [{ source: "/:path*", headers: security }];
  },

  async redirects() {
    return [
      { source: `/${defaultLang}`, destination: "/", permanent: true },
      { source: `/${defaultLang}/:path*`, destination: "/:path*", permanent: true },
      ...Object.entries(moved).map(([source, destination]) => ({ source, destination, permanent: true })),
    ];
  },

  /** English pages live in app/[lang] like every other language, but their addresses have no prefix. */
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [
        { source: "/", destination: `/${defaultLang}` },
        { source: `/:path((?!(?:${outside})(?:/|$)).+)`, destination: `/${defaultLang}/:path` },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
