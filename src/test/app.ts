import { vi } from 'vitest'
import { screen, userEvent, within } from './render'

/* What the tests of the whole page share: filling in the form and reading the breakdown. */

type User = ReturnType<typeof userEvent.setup>

/**
 * Makes it midday on this date in Singapore, which decides the year the page opens on and the days
 * left to the deadline. Only `Date` is faked, so timers run as usual; undo it with
 * `vi.useRealTimers()`.
 */
export function setToday(isoDate: string) {
  vi.setSystemTime(new Date(`${isoDate}T12:00:00+08:00`))
}

/** The form starts blank: enter a $6,000 monthly salary and a $6,000 bonus. */
export async function enterIncome(user: User) {
  await user.type(screen.getByLabelText('Monthly salary'), '6000')
  await user.type(screen.getByLabelText('Annual bonus'), '6000')
}

/** The form starts blank: enter $8,000 a month and a $20,000 bonus, which is $5,029.00 in tax. */
export async function enterBiggerIncome(user: User) {
  await user.type(screen.getByLabelText('Monthly salary'), '8000')
  await user.type(screen.getByLabelText('Annual bonus'), '20000')
}

/** Opens the breakdown, and hands back its table. */
export async function openBreakdown(user: User) {
  await user.click(screen.getByRole('button', { name: 'How your tax is calculated' }))
  return screen.getByRole('table', { name: 'Tax calculation breakdown' })
}

/**
 * The amount cells of the row with this label in the breakdown. A row's small print is part of its
 * name, so this matches on how the name starts.
 */
export function amounts(table: HTMLElement, label: string): string[] {
  const row = within(table)
    .getByRole('rowheader', { name: (name) => name.startsWith(label) })
    .closest('tr')!
  return within(row).getAllByRole('cell').map((cell) => cell.textContent ?? '')
}
