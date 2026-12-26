import type { Metadata } from "next";
import { brand, levelColors, type Level } from "@/brand/brand";
import { contrast } from "@/brand/derive";
import { Logo } from "@/brand/logo";
import { Figure } from "@/components/figure";
import { PageFrame } from "@/components/page-frame";
import { levels } from "@/content/levels";
import { home } from "@/content/site";
import { CONTACT_TOPICS } from "@/lib/contact";

/** A page for checking the brand after a change. It is in no menu, not in the sitemap and closed to search engines. */
export const metadata: Metadata = { title: "Brand check", robots: { index: false, follow: false } };

const steps: Level[] = [0, 1, 2, 3, 4, 5];
const nameOf = (level: Level) => (level === 0 ? "Light page" : `Level ${level}, ${levels[level - 1].word}`);

export default function BrandPage() {
  return (
    <PageFrame>
      <div className="plain brand-check">
        <h1 className="question">Brand check</h1>
        <p className="invitation">
          Everything here comes from src/brand/brand.ts. The steps for a change are in src/brand/README.md.
        </p>

        <h2>Logo</h2>
        <div className="brand-row">
          {(["light", "dark"] as const).map((on) => (
            <div key={on} data-level={on === "dark" ? 4 : 0} className="brand-box">
              {[1, 1.5, 2].map((zoom) => (
                <div key={zoom} style={{ zoom }}>
                  <Logo on={on} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="brand-row brand-icons">
          {[16, 32, 64, 96].map((size) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={size} src="/icon" alt={`Favicon at ${size} pixels`} width={size} height={size} />
          ))}
        </div>
        <div className="brand-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/opengraph-image" alt="Share image" width={600} height={315} />
        </div>

        <h2>Colours</h2>
        <p>The one brand colour, deep, is {brand.colors.deep}. Text needs a contrast of at least 4.5.</p>
        <div className="brand-row">
          {steps.map((level) => {
            const { background, text, softText } = levelColors(level);
            return (
              <div key={level} data-level={level} className="brand-box">
                <p>{nameOf(level)}</p>
                <p>
                  {background} with {text}
                </p>
                <p>Contrast {contrast(background, text).toFixed(1)}</p>
                <p style={{ color: softText }}>Quieter text {contrast(background, softText).toFixed(1)}</p>
              </div>
            );
          })}
        </div>

        <h2>Type</h2>
        <p className="headline" lang="hi">
          {home.headlineHindi.join(" ")}
        </p>
        <p className="question">{home.headline}</p>
        <p className="question-hindi" lang="hi">
          चित्रण, विश्लेषण, प्रमाण, आस्वादन, संकल्प, बुद्धि, वृत्ति, चित्त
        </p>
        <p>{home.invitation}</p>
        <p className="note">Quieter text, used in the footer and under forms.</p>

        <h2>Links, buttons and form</h2>
        <p>
          <a href="#links">A link in a line of text</a>
        </p>
        <div id="links" className="form brand-form">
          <div>
            <label htmlFor="brand-field">A field</label>
            <input id="brand-field" className="field" defaultValue="Some words" />
          </div>
          <div>
            <label htmlFor="brand-select">A choice</label>
            <select id="brand-select" className="field">
              {CONTACT_TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="alert">
            <p>A message when something needs fixing</p>
          </div>
          <div>
            <button type="button" className="button">
              A button
            </button>
          </div>
        </div>

        <h2>The five levels and the moving figure</h2>
        <div className="brand-row">
          {steps.map((level) => (
            <div key={level} data-level={level} className="brand-box">
              <Figure ring={level} />
              <p>{nameOf(level)}</p>
              <p>{level > 0 ? levels[level - 1].question : home.headline}</p>
              <a href="#links">A link on this level</a>
            </div>
          ))}
        </div>
      </div>
    </PageFrame>
  );
}
