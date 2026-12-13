import { act } from '@testing-library/react'

/*
 * jsdom has no layout, so it has no IntersectionObserver either. This fake never reports on its
 * own: a test says when an element comes into view or leaves it, with `setIntersecting`.
 */

const observers = new Set<FakeIntersectionObserver>()

export class FakeIntersectionObserver implements IntersectionObserver {
  readonly root = null
  readonly rootMargin = ''
  readonly scrollMargin = ''
  readonly thresholds: readonly number[] = []
  readonly targets = new Set<Element>()
  private readonly callback: IntersectionObserverCallback

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
    observers.add(this)
  }

  observe(target: Element) {
    this.targets.add(target)
  }

  unobserve(target: Element) {
    this.targets.delete(target)
  }

  disconnect() {
    this.targets.clear()
    observers.delete(this)
  }

  takeRecords(): IntersectionObserverEntry[] {
    return []
  }

  report(target: Element, isIntersecting: boolean) {
    const entry = {
      target,
      isIntersecting,
      intersectionRatio: isIntersecting ? 1 : 0,
      time: 0,
    } as IntersectionObserverEntry
    this.callback([entry], this)
  }
}

/** Tells every observer watching `target` that it is now inside the viewport, or outside it. */
export function setIntersecting(target: Element, isIntersecting: boolean) {
  act(() => {
    for (const observer of observers) {
      if (observer.targets.has(target)) observer.report(target, isIntersecting)
    }
  })
}

/** How many observers are watching `target` right now. */
export function observerCount(target: Element): number {
  return [...observers].filter((observer) => observer.targets.has(target)).length
}

/** Drops observers a test left behind. */
export function resetObservers() {
  observers.clear()
}
