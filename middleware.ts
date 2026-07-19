// Protects authenticated pages and redirects valid sessions away from auth screens.
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/config/env";
import { verifySessionToken } from "@/lib/auth/jwt";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get(env.SESSION_COOKIE_NAME)?.value;
  const authPage = request.nextUrl.pathname === "/login" || request.nextUrl.pathname === "/register";
  let valid = false;
  if (token) { try { await verifySessionToken(token); valid = true; } catch { valid = false; } }
  if (!valid && !authPage) return NextResponse.redirect(new URL("/login", request.url));
  if (valid && authPage) return NextResponse.redirect(new URL("/landing", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/landing/:path*", "/group/:path*", "/explore/:path*", "/profile/:path*", "/login", "/register"] };
