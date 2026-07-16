import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const AUTH_COOKIE = "team_preview_auth";
const expectedPassword =
  process.env.PREVIEW_PASSWORD?.trim() ??
  process.env.NEXT_PUBLIC_PREVIEW_PASSWORD?.trim() ??
  "african-msdi-preview";

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => ({ password: "" }));
  const password = typeof payload.password === "string" ? payload.password : "";

  if (password !== expectedPassword) {
    return NextResponse.json({ error: "Incorrect preview password." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: AUTH_COOKIE,
    value: password,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  return response;
}
