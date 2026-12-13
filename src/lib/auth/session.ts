import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const COOKIE_NAME = "sehatia_session";

function getSecret() {
  const raw =
    process.env.JWT_SECRET || "sehatia_default_secret_key_minimal_32_karakter";
  return new TextEncoder().encode(raw);
}

export interface SessionPayload {
  userId: string;
  phoneNumber: string;
}

export async function createSessionCookie(payload: SessionPayload) {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      userId: payload.userId as string,
      phoneNumber: payload.phoneNumber as string,
    };
  } catch {
    return null;
  }
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function createTelegramLoginToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({ ...payload, purpose: "telegram_magic_login" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(getSecret());
}

export async function verifyTelegramLoginToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (payload.purpose !== "telegram_magic_login") return null;
    if (!payload.userId || !payload.phoneNumber) return null;
    return {
      userId: payload.userId as string,
      phoneNumber: payload.phoneNumber as string,
    };
  } catch {
    return null;
  }
}
