import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

// App pages behind the sidebar shell require a signed-in Clerk session.
// Landing (`/`, `/landing`) and the auth pages stay public.
const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/medications(.*)',
  '/appointments(.*)',
  '/health-monitoring(.*)',
  '/settings(.*)',
  '/ai-risk-predictor(.*)',
  '/education(.*)',
  '/emergency(.*)',
  '/pregnancy-timeline(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    // Send signed-out users to this app's own sign-in page. The app has no
    // `/login` route and Clerk never sets a custom `token` cookie.
    await auth.protect({
      unauthenticatedUrl: new URL('/sign-in', req.url).toString(),
    })
  }
})

export const config = {
  // Explicit paths only: the previous negative-lookahead regex caused
  // 500 MIDDLEWARE_INVOCATION_FAILED on Vercel for this repo.
  matcher: [
    '/dashboard/:path*',
    '/medications/:path*',
    '/appointments/:path*',
    '/health-monitoring/:path*',
    '/settings/:path*',
    '/ai-risk-predictor/:path*',
    '/education/:path*',
    '/emergency/:path*',
    '/pregnancy-timeline/:path*',
    '/api/:path*',
  ],
}
