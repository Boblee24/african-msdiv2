import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const AUTH_COOKIE = "team_preview_auth";
const previewPassword =
  process.env.PREVIEW_PASSWORD?.trim() ??
  process.env.NEXT_PUBLIC_PREVIEW_PASSWORD?.trim() ??
  "african-msdi-preview";

export function middleware(request: NextRequest) {
  const url = new URL(request.url);
  const { pathname } = url;

  void fetch(`${process.env.NEXT_PUBLIC_URL || url.origin}/api/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: pathname }),
  }).catch((error) => {
    console.error("Visit tracking failed:", error);
  });

  if (pathname.startsWith("/_next") || pathname.startsWith("/api") || pathname === "/favicon.ico") {
    return NextResponse.next();
  }

  const isAuthenticated = request.cookies.get(AUTH_COOKIE)?.value === previewPassword;

  if (!isAuthenticated && pathname !== "/login") {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${url.search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/login" && isAuthenticated) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
