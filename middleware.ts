import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (/^\/(ar|en)(\/|$)/.test(pathname)) return;
  // خلف بروكسي Hostinger عنوان السيرفر الداخلي بيبقى 0.0.0.0:3000، فنبني الرابط من هيدرز البروكسي
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
  const origin = host ? `${proto}://${host}` : req.nextUrl.origin;
  return NextResponse.redirect(new URL(`/en${pathname === "/" ? "" : pathname}${search}`, origin), 307);
}
export const config = { matcher: ["/((?!_next|api|admin|go|media|.*\\..*).*)"] };
