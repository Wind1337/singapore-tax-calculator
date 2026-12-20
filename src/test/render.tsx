import type { ReactElement } from 'react'
import { render as rtlRender } from '@testing-library/react'
import { AppProviders } from '@/AppProviders'

// The same providers as the app, so tests run with the real theme and colour scheme manager.
// `wrapper` (not wrapping `ui` by hand) so that RTL's `rerender` keeps the provider.
export function render(ui: ReactElement) {
  return rtlRender(ui, { wrapper: AppProviders })
}

export { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
export { default as userEvent } from '@testing-library/user-event'
