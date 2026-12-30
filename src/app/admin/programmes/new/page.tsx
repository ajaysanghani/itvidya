import type { Metadata } from "next";
import { NewProgrammeForm } from "@/components/admin/content-forms";
import { adminPage, Heading } from "@/components/admin/frame";

export const metadata: Metadata = { title: "Add a programme" };

export default adminPage(async () => (
  <>
    <Heading title="Add a programme" back={{ href: "/admin/programmes", label: "All programmes" }} note="It starts as a draft. You add the days and the texts next, and publish it when it is ready." />
    <NewProgrammeForm />
  </>
));
