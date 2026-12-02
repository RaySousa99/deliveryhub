import { NextResponse, type NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const nonce=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  const api=new URL(process.env.NEXT_PUBLIC_API_URL??'http://localhost:8000/api/v1').origin;
  const dev=process.env.NODE_ENV==='development';
  const policy=["default-src 'self'",`script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev?" 'unsafe-eval'":''}`,"style-src 'self' 'unsafe-inline'",`img-src 'self' data: blob: ${api}`,"font-src 'self' data:",`connect-src 'self' ${api}${dev?' ws://localhost:* ws://127.0.0.1:*':''}`,"worker-src 'self'",`media-src 'self' ${api}`,"object-src 'none'","base-uri 'self'","form-action 'self'","frame-ancestors 'none'"].join('; ');
  const headers=new Headers(request.headers);headers.set('x-nonce',nonce);headers.set('Content-Security-Policy',policy);
  const response=NextResponse.next({request:{headers}});
  response.headers.set('Content-Security-Policy',policy);
  return response;
}

export const config={matcher:['/((?!api|_next/static|_next/image|favicon.ico|icons/|sw.js|manifest.json|offline.html).*)']};
