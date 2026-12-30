"use server";

import type { ReactNode } from "react";
import { Prose } from "@/components/prose";
import { db } from "@/data";
import { withFiles } from "@/lib/markdown";
import { currentAdmin } from "../session";

/** Draws a text exactly as it will look on the site, before it is saved. */
export async function previewText(markdown: string, place?: { table: "modules" | "articles"; id: string }): Promise<ReactNode> {
  if (!(await currentAdmin())) return null;
  const text = String(markdown).slice(0, 60_000);
  if (!place) return <Prose markdown={text} lower={1} />;
  const store = await db();
  const id = String(place.id);
  const names = (place.table === "modules" ? (await store.modules.get(id))?.materials : (await store.articles.get(id))?.file)?.map((file) => file.name) ?? [];
  const base = `/api/media/${place.table}/${encodeURIComponent(id)}/${place.table === "modules" ? "materials" : "file"}`;
  return <Prose markdown={withFiles(text, names, base)} lower={place.table === "modules" ? 1 : 0} />;
}
