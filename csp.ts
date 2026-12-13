import type { Plugin } from 'vite'

/*
 * The page's promise is that nothing you type leaves it. This policy makes the browser hold the
 * page to that: `connect-src 'none'` blocks fetch, XHR, WebSocket, EventSource and beacons, and
 * `form-action 'none'` blocks form posts. Styles allow `'unsafe-inline'` because Mantine adds
 * <style> tags at run time; scripts do not.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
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
