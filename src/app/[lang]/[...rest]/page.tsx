import { notFound } from "next/navigation";

/** Every address that no other page answers. */
export default function MissingPage() {
  notFound();
}

export const instant = false;
