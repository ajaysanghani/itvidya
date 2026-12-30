import { NextResponse, type NextRequest } from "next/server";

/**
 * Sends visitors who are not logged in to the login page before a private page is drawn. It only
 * looks whether the session cookie is there. Whether it is valid, and what it opens, is checked by
 * every page and every action on the server, so nothing depends on this file.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has("itvidya_session") || request.method !== "GET") return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  const lang = /^\/(hi|gu)\//.exec(pathname)?.[0].slice(0, -1) ?? "";
  const login = new URL(`${lang}/login`, request.url);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    "/:lang(hi|gu)?/(dashboard|learn|journal|account|checkout)/:path*",
    "/(dashboard|learn|journal|account|checkout|admin)/:path*",
  ],
};
