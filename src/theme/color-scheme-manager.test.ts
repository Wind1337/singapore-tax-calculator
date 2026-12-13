import { afterEach, describe, expect, it, vi } from 'vitest'
import { memoryColorSchemeManager } from './color-scheme-manager'

describe('memoryColorSchemeManager', () => {
  afterEach(() => vi.restoreAllMocks())

  it('hands back the default until a scheme is set', () => {
    const manager = memoryColorSchemeManager()
    expect(manager.get('auto')).toBe('auto')
    expect(manager.get('light')).toBe('light')
  })

  it('remembers a scheme that is set, for this manager only', () => {
    const manager = memoryColorSchemeManager()
    manager.set('dark')
    expect(manager.get('auto')).toBe('dark')
    expect(memoryColorSchemeManager().get('auto')).toBe('auto')
  })

  it('forgets the scheme when cleared', () => {
    const manager = memoryColorSchemeManager()
    manager.set('light')
    manager.clear()
    expect(manager.get('auto')).toBe('auto')
  })

  it('can be subscribed to and unsubscribed from without effect', () => {
    const manager = memoryColorSchemeManager()
    const onUpdate = vi.fn()
    expect(() => {
      manager.subscribe(onUpdate)
      manager.set('dark')
      manager.unsubscribe()
    }).not.toThrow()
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('never touches storage, cookies or the window', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem')
    const cookie = vi.spyOn(Document.prototype, 'cookie', 'set')
    const listen = vi.spyOn(window, 'addEventListener')

    const manager = memoryColorSchemeManager()
    manager.get('auto')
    manager.set('dark')
    manager.subscribe(() => {})
    manager.unsubscribe()
    manager.clear()

    for (const spy of [getItem, setItem, removeItem, cookie, listen]) {
      expect(spy).not.toHaveBeenCalled()
    }
  })
})
