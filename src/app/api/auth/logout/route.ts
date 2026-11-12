import { NextResponse } from 'next/server';
import { TOKEN_COOKIE_NAME, getCookieOptions } from '@/lib/auth';

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: 'Logged out successfully',
  });

  // Clear cookie by expiring it immediately
  response.cookies.set(TOKEN_COOKIE_NAME, '', {
    ...getCookieOptions(),
    maxAge: 0,
  });

  return response;
}

