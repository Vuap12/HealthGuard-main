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
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes so Clerk `auth()` works in Route Handlers
    '/(api|trpc)(.*)',
  ],
}
