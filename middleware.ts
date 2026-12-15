import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (/^\/(ar|en)(\/|$)/.test(pathname)) return;
  // Location نسبي: يشتغل صح خلف بروكسي Hostinger
  return new Response(null, { status: 307, headers: { Location: `/ar${pathname === "/" ? "" : pathname}${search}` } });
}
export const config = { matcher: ["/((?!_next|api|admin|go|.*\\..*).*)"] };
