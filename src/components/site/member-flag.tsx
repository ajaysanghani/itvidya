/**
 * Runs before the page is painted. A small cookie without any personal detail says that someone is
 * logged in, so that a ready-made page can show the right menu at once. It opens nothing: every page
 * and action with private content checks the real session on the server.
 */
export const MEMBER_COOKIE = "itvidya_member";

const script = `(function(){var m=/(?:^|; )${MEMBER_COOKIE}=(learner|admin)/.exec(document.cookie);if(m)document.documentElement.dataset.member=m[1]})()`;

export function MemberFlag() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
