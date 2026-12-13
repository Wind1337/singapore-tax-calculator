import type { Plugin } from 'vite'

/*
 * The page's promise is that nothing you type leaves it. This policy makes the browser hold the
 * page to that: `connect-src 'none'` blocks fetch, XHR, WebSocket, EventSource and beacons, and
 * `form-action 'none'` blocks form posts. `worker-src`, `frame-src`, `media-src` and
 * `manifest-src` are shut because the page uses none of them, and `base-uri 'none'` because no
 * <base> tag is used. Styles allow `'unsafe-inline'` because Mantine adds <style> tags at run
 * time; scripts do not.
 *
 * There is no `frame-ancestors` here: browsers ignore it in a <meta> tag, and GitHub Pages cannot
 * send response headers. Being framed by another site is handled in the page instead
 * (`src/lib/framing.ts` and `FramedNotice`). The policy blocks requests, not navigation; the
 * source and build checks (`src/privacy.test.ts`, `npm run check:bundle`) cover that.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'none'",
  "object-src 'none'",
  "worker-src 'none'",
  "frame-src 'none'",
  "media-src 'none'",
  "manifest-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

/** Puts the policy in a <meta> tag at the start of the built page's <head>. */
export function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
    ],
  }
}
