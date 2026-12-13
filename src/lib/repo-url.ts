/**
 * Where the source code lives, when the build knows (`VITE_REPO_URL`); otherwise undefined and
 * the page names the code in plain text. Only http(s) addresses are used.
 */
export function repoUrl(): string | undefined {
  const url = import.meta.env.VITE_REPO_URL?.trim()
  return url && /^https?:\/\//i.test(url) ? url : undefined
}
