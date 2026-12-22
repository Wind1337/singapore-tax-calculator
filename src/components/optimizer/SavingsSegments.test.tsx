import { describe, expect, it } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import { buildSavingsCurve } from '@/domain/optimizer/savings-curve'
import { withCI } from '@/domain/optimizer/test-helpers'
import { getRules } from '@/domain/rules'
import { render, screen } from '@/test/render'
import { SavingsSegments } from './SavingsSegments'

const rules = getRules(2027)

function items() {
  return screen.getAllByRole('listitem').map((li) => li.textContent)
}

describe('SavingsSegments', () => {
  it('lists what each part of the contribution saves, ending with the no-saving tail', () => {
    render(<SavingsSegments curve={buildSavingsCurve(withCI(30_000), rules)} />)
    expect(items()).toEqual([
      'The first $10,000 saves 2¢ per $1 ($200).',
      "Above $10,000, additional contributions won't save any more tax this year.",
    ])
  })

  it('says "next" for every part after the first', () => {
    // Chargeable income of 130,000 sits in the 15% band; the first 10,000 reaches the 11.5% band.
    render(<SavingsSegments curve={buildSavingsCurve(withCI(130_000), rules)} />)
    const [first, second] = items()
    expect(first).toMatch(/^The first \$10,000 saves 15¢ per \$1 \(\$1,500\)\.$/)
    expect(second).toMatch(/^The next \$21,300 saves 11\.5¢ per \$1 \(\$2,449\.50\)\.$/)
  })

  it('shows the cents of a short part, so a saving is never "$0"', () => {
    // $30,008 is $8 above the edge of the 3.5% band.
    render(<SavingsSegments curve={buildSavingsCurve(withCI(30_008), rules)} />)
    expect(items()[0]).toBe('The first $8 saves 3.5¢ per $1 ($0.28).')
  })

  it('says there is no room when every lever is used up', () => {
    const full = {
      ...defaultProfile,
      srsSoFar: rules.srs.capCitizenPr,
      cpfTopUpSelfSoFar: rules.cpfTopUp.selfCap,
      cpfTopUpFamilySoFar: rules.cpfTopUp.familyCap,
    }
    render(<SavingsSegments curve={buildSavingsCurve(full, rules)} />)
    expect(items()).toEqual(['No contribution room left this year.'])
  })
})
