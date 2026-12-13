import { NextRequest, NextResponse } from "next/server";
import {
  createSessionCookie,
  verifyTelegramLoginToken,
} from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  const payload = token ? await verifyTelegramLoginToken(token) : null;

  if (!payload) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  await createSessionCookie(payload);
  return NextResponse.redirect(new URL("/dashboard", req.url));
}
