import { Button } from "@/components/ui/button";
import { removeDraft, setPublished } from "@/server/actions/admin";
import { Act } from "./act";

interface PublishProps {
  table: "domains" | "contributors" | "articles";
  id: string;
  name: string;
  status: string | null;
  /** Its page on the site. */
  page: string;
  /** What else changes when it leaves the site. */
  effect: string;
}

/** Publishing, unpublishing and deleting a domain, a profile or an article. */
export function Publish({ table, id, name, status, page, effect }: PublishProps) {
  if (status === "Published") {
    return (
      <>
        <Button asChild look="outline">
          <a href={page}>See it on the site</a>
        </Button>
        <Act
          look="outline"
          action={setPublished.bind(null, table, id, false)}
          done="It is no longer on the site."
          confirm={{ title: `Unpublish ${name}?`, body: effect, yes: "Unpublish", look: "main" }}
        >
          Unpublish
        </Act>
      </>
    );
  }
  return (
    <>
      <Act
        look="quiet"
        className="text-madder hover:bg-madder-wash"
        action={removeDraft.bind(null, table, id)}
        done="The draft is deleted."
        next={`/admin/${table}`}
        confirm={{ title: `Delete ${name}?`, body: "It goes to the trash in Notion, where it can be restored for 30 days.", yes: "Delete" }}
      >
        Delete
      </Act>
      <Act action={setPublished.bind(null, table, id, true)} done={`${name} is published.`}>
        Publish
      </Act>
    </>
  );
}
