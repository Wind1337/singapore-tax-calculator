import { describe, expect, it } from 'vitest'
import { isFramed } from './framing'

describe('isFramed', () => {
  it('is false when the page is its own top window', () => {
    const win = {} as Window
    Object.defineProperty(win, 'self', { value: win })
    Object.defineProperty(win, 'top', { value: win })
    expect(isFramed(win)).toBe(false)
  })

  it('is true when another window holds the page', () => {
    const win = {} as Window
    Object.defineProperty(win, 'self', { value: win })
    Object.defineProperty(win, 'top', { value: {} })
    expect(isFramed(win)).toBe(true)
  })

  it('is true when the browser refuses to say who the top window is', () => {
    const win = {} as Window
    Object.defineProperty(win, 'self', { value: win })
    Object.defineProperty(win, 'top', {
      get() {
        throw new DOMException('Blocked a frame from accessing a cross-origin frame.', 'SecurityError')
      },
    })
    expect(isFramed(win)).toBe(true)
  })

  it('is false in the test window, which is not in a frame', () => {
    expect(isFramed()).toBe(false)
  })
})
