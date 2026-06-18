import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = process.env.JWT_SECRET || 'preven-lis-vcl-super-secret-jwt-key-change-this-in-production-2026';
const key = new TextEncoder().encode(JWT_SECRET);
const COOKIE_NAME = 'preven_lis_session';

async function decrypt(token: string) {
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['HS256'],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionToken = request.cookies.get(COOKIE_NAME)?.value;

  // Let static assets and API routes pass
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 1. Verify token
  const hasValidSession = sessionToken ? await decrypt(sessionToken) : null;

  // 2. Redirect Rules
  if (pathname === '/login') {
    if (hasValidSession) {
      // If already logged in, redirect to dashboard home
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  // If not logged in and accessing protected routes
  if (!hasValidSession) {
    const loginUrl = new URL('/login', request.url);
    // Remember original URL to redirect after login (optional)
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Apply middleware to all routes except public API endpoints if any
  matcher: ['/((?!api/reports/[^/]+/pdf).*)'],
};
