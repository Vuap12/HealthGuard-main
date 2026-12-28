import assert from 'node:assert/strict'
import { test, vi } from 'vitest'

// Mock Clerk so the test exercises this repo's route list and redirect target
// without needing real Clerk keys. `clerkMiddleware` returns the handler as-is
// and `createRouteMatcher` matches the `(.*)` suffix patterns used in
// middleware.ts against the request pathname.
vi.mock('@clerk/nextjs/server', () => ({
  clerkMiddleware: (handler: unknown) => handler,
  createRouteMatcher: (patterns: string[]) => {
    const regexes = patterns.map(
      (pattern) =>
        new RegExp(`^${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\(\\.\\*\\)', '(.*)')}$`),
    )
    return (req: { nextUrl: URL }) =>
      regexes.some((regex) => regex.test(req.nextUrl.pathname))
  },
}))

import middleware, { config } from '../middleware'

type Handler = (
  auth: { protect: (options: { unauthenticatedUrl: string }) => Promise<void> },
  req: { url: string; nextUrl: URL },
) => Promise<void>

const handler = middleware as unknown as Handler

async function run(path: string) {
  const protect = vi.fn(async (_options: { unauthenticatedUrl: string }) => {})
  const url = `http://localhost${path}`
  await handler({ protect }, { url, nextUrl: new URL(url) })
  return protect
}

const protectedRoutes = [
  '/dashboard',
  '/medications',
  '/appointments',
  '/health-monitoring',
  '/settings',
  '/ai-risk-predictor',
  '/education',
  '/emergency',
  '/pregnancy-timeline',
]

for (const route of protectedRoutes) {
  test(`middleware protects ${route} and sends signed-out users to /sign-in`, async () => {
    const protect = await run(route)
    assert.equal(protect.mock.calls.length, 1)
    assert.equal(
      protect.mock.calls[0][0].unauthenticatedUrl,
      'http://localhost/sign-in',
    )
  })
}

test('middleware protects nested private routes', async () => {
  const protect = await run('/dashboard/overview')
  assert.equal(protect.mock.calls.length, 1)
})

for (const route of ['/', '/landing', '/sign-in', '/sign-up']) {
  test(`middleware leaves public route ${route} alone`, async () => {
    const protect = await run(route)
    assert.equal(protect.mock.calls.length, 0)
  })
}

test('middleware matcher uses explicit paths, no negative-lookahead regex', () => {
  // The lookahead matcher caused 500 MIDDLEWARE_INVOCATION_FAILED on Vercel
  // for this repo, so the matcher must stay an explicit path list.
  assert.deepEqual(config.matcher, [
    ...protectedRoutes.map((route) => `${route}/:path*`),
    '/api/:path*',
  ])
  assert.ok(config.matcher.every((pattern) => !pattern.includes('(?!')))
})
