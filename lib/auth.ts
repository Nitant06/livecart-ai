import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

// Convert secret string into raw bytes
const secret = new TextEncoder().encode(process.env.JWT_SECRET);
export const COOKIE_NAME = "livecart_session";

export type SessionPayload = {
  sellerId: number;
  slug: string;
};

// Create a signed JWT valid for 7 days
export async function signToken(payload: SessionPayload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

// Verify a JWT and return its data
export async function verifyToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

// Save the JWT inside a secure HTTP-only cookie

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
}
