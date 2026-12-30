import type { Metadata } from "next";
import { Act } from "@/components/admin/act";
import { adminPage, Heading, Section, Status } from "@/components/admin/frame";
import { dataMode } from "@/data";
import { refreshContent } from "@/server/actions/admin";
import { readSetup } from "@/server/admin/setup";

export const metadata: Metadata = { title: "Setup" };

const words = { ready: "Ready", test: "For testing", missing: "Missing" };

export default adminPage(async () => (
  <>
    <Heading title="Setup" note="What the site is connected to. Keys are never shown here. The guide docs/SETUP.md in the code explains each one." />
    <ul className="border-t">
      {readSetup().map(({ name, state, text }) => (
        <li key={name} className="grid gap-x-8 gap-y-1 border-b py-4 sm:grid-cols-[14rem_minmax(0,1fr)_auto]">
          <h2 className="font-text font-semibold">{name}</h2>
          <p className="wrap-anywhere text-ink-soft sm:row-start-1 sm:col-start-2">{text}</p>
          <div className="sm:text-right">
            <Status>{words[state]}</Status>
          </div>
        </li>
      ))}
    </ul>
    {dataMode() === "notion" && (
      <div className="mt-10">
        <Section title="Changes made in Notion" note="They show on the site within about ten minutes. What you save here shows at once.">
          <Act look="outline" action={refreshContent} done="The site has read Notion again.">
            Read Notion again now
          </Act>
        </Section>
      </div>
    )}
  </>
));
