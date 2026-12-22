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
})
