import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { notFound } from "@/content/site";

export const metadata: Metadata = { title: notFound.heading, robots: { index: false } };

export default function NotFound() {
  return (
    <PageFrame>
      <div className="plain">
        <h1 className="question">{notFound.heading}</h1>
        <Link href={notFound.link.href} className="go">
          {notFound.link.label}
        </Link>
      </div>
    </PageFrame>
  );
}
