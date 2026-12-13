import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { FakeIntersectionObserver, resetObservers } from './intersection-observer'

// Vitest globals are off, so RTL's automatic cleanup is never registered.
afterEach(() => {
  cleanup()
  resetObservers()
})

// jsdom lacks matchMedia and ResizeObserver; Mantine (and charts) need both.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
})

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverStub

// jsdom lays nothing out either, so it has no IntersectionObserver. This fake reports only when a
// test calls `setIntersecting` (see ./intersection-observer).
globalThis.IntersectionObserver = FakeIntersectionObserver

// Mantine's documented jsdom stubs (Select/Combobox scroll options into view,
// and jsdom's getComputedStyle rejects the pseudo-element argument).
Element.prototype.scrollIntoView = () => {}

const { getComputedStyle } = window
window.getComputedStyle = (elt) => getComputedStyle(elt)
