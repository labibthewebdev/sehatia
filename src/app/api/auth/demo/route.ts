import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  await createSessionCookie({
    userId: "demo-umkm",
    phoneNumber: "demo-umkm",
  });
  return NextResponse.redirect(new URL("/dashboard", req.url));
}
