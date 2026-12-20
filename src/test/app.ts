import { screen, userEvent, within } from './render'

/* What the tests of the whole page share: filling in the form and reading the breakdown. */

type User = ReturnType<typeof userEvent.setup>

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
  await user.click(screen.getByRole('button', { name: 'How we got this number' }))
  return screen.getByRole('table', { name: 'How your tax is worked out' })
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
