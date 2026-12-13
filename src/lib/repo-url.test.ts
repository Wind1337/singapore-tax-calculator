import { afterEach, describe, expect, it, vi } from 'vitest'
import { repoUrl } from './repo-url'

describe('repoUrl', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('is undefined when the build does not know the repository', () => {
    vi.stubEnv('VITE_REPO_URL', '')
    expect(repoUrl()).toBeUndefined()
  })

  it('is the configured address, trimmed', () => {
    vi.stubEnv('VITE_REPO_URL', '  https://github.com/example/sg-tax  ')
    expect(repoUrl()).toBe('https://github.com/example/sg-tax')
  })

  it('ignores anything that is not an https address', () => {
    vi.stubEnv('VITE_REPO_URL', 'javascript:alert(1)')
    expect(repoUrl()).toBeUndefined()
    vi.stubEnv('VITE_REPO_URL', 'http://github.com/example/sg-tax')
    expect(repoUrl()).toBeUndefined()
    vi.stubEnv('VITE_REPO_URL', 'data:text/html,hi')
    expect(repoUrl()).toBeUndefined()
    vi.stubEnv('VITE_REPO_URL', '   ')
    expect(repoUrl()).toBeUndefined()
  })
})
