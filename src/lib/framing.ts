/**
 * Whether the page is shown inside another page (an iframe, frame or embed). Asking a window
 * who its top window is can be refused across origins, which is itself the answer: framed.
 */
export function isFramed(win: Window = window): boolean {
  try {
    return win.self !== win.top
  } catch {
    return true
  }
}
