import { jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "livecart_session";
const secret = new TextEncoder().encode(process.env.JWT_SECRET!);

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  const token = request.cookies.get(COOKIE_NAME)?.name;

  let isLoggedIn = false;
  if (token) {
    try {
      await jwtVerify(token, secret);
      isLoggedIn = true;
    } catch {
      isLoggedIn = false;
    }
  }

  if (path.startsWith("/dashboard") && !isLoggedIn) {
    return NextResponse.redirect(new URL("/auth", request.url));
  }

  if (path.startsWith("/auth") && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/auth/:path*"],
};
