import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_expenseflow_production_grade_security_2026_xyz';
const secretKey = new TextEncoder().encode(JWT_SECRET);
const TOKEN_COOKIE_NAME = 'auth_token';

async function isAuthenticated(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(TOKEN_COOKIE_NAME)?.value;
  if (!token) return false;

  try {
    await jwtVerify(token, secretKey);
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuth = await isAuthenticated(request);

  const isAuthPage = pathname === '/login' || pathname === '/register';

  // If visiting login or register while already authenticated, redirect to dashboard
  if (isAuthPage) {
    if (isAuth) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  // Protect the dashboard and budgets paths
  if (pathname === '/' || pathname === '/budgets') {
    if (!isAuth) {
      const loginUrl = new URL('/login', request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/budgets', '/login', '/register'],
};
