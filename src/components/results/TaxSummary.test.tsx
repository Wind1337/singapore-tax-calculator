import { describe, expect, it } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import { getRules } from '@/domain/rules'
import type { YearRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { formatSGD } from '@/lib/format'
import { render, screen } from '@/test/render'
import { TaxSummary } from './TaxSummary'

const rules = getRules(2027)

function renderSummary(patch: Partial<TaxProfile>, customRules: YearRules = rules) {
  render(
    <TaxSummary
      breakdown={calculateTax({ ...defaultProfile, ...patch }, customRules)}
      rules={customRules}
    />,
  )
}

describe('TaxSummary', () => {
  it('reads as a sentence: the tax, the share of income and what the next dollar of relief saves', () => {
    renderSummary({ monthlySalary: 8_000, annualBonus: 20_000 })

    expect(screen.getByText("You'll pay about")).toBeInTheDocument()
    expect(screen.getByText('$5,029.00')).toBeInTheDocument()
    expect(
      screen.getByText(
        'in tax for YA2027 (4.3% of your income). Every extra $1 of tax relief saves you 11.5¢.',
      ),
    ).toBeInTheDocument()
  })

  it('asks for a salary when there is no salary and no bonus', () => {
    renderSummary({ monthlySalary: 0, annualBonus: 0 })

    expect(screen.getByText('Enter your salary to see your tax.')).toBeInTheDocument()
    expect(screen.queryByText(/you'll pay about/i)).not.toBeInTheDocument()
  })

  it('shows the tax when there is only a bonus', () => {
    renderSummary({ monthlySalary: 0, annualBonus: 50_000 })

    expect(screen.queryByText('Enter your salary to see your tax.')).not.toBeInTheDocument()
    expect(screen.getByText("You'll pay about")).toBeInTheDocument()
  })

  it('says the Parenthood Tax Rebate covers the tax when it brings the tax to $0', () => {
    renderSummary({ monthlySalary: 8_000, annualBonus: 20_000, parenthoodTaxRebateBalance: 10_000 })

    expect(screen.getByText('$0.00')).toBeInTheDocument()
    expect(
      screen.getByText("in tax for YA2027. Your Parenthood Tax Rebate covers this year's tax."),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Every extra \$1 of tax relief/)).not.toBeInTheDocument()
  })

  it('keeps the usual sentence when a Parenthood Tax Rebate only covers part of the tax', () => {
    renderSummary({ monthlySalary: 8_000, annualBonus: 20_000, parenthoodTaxRebateBalance: 1_000 })

    expect(screen.getByText('$4,029.00')).toBeInTheDocument()
    expect(screen.queryByText(/Parenthood Tax Rebate covers/)).not.toBeInTheDocument()
  })

  // $150,000 of income less the $80,000 cap leaves $70,000: $2,650 of tax, 1.8% of the income.
  it('says the reliefs are at the cap, instead of what the next dollar of relief saves', () => {
    renderSummary({ monthlySalary: 10_000, annualBonus: 30_000, otherReliefs: 60_000 })

    expect(
      screen.getByText(
        `in tax for YA2027 (1.8% of your income). You've already reached the ${formatSGD(rules.reliefCap)} relief cap.`,
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Every extra \$1 of tax relief/)).not.toBeInTheDocument()
  })

  it('keeps the usual sentence while the reliefs are under the cap', () => {
    renderSummary({ monthlySalary: 10_000, annualBonus: 30_000, otherReliefs: 10_000 })

    expect(screen.getByText(/Every extra \$1 of tax relief saves you/)).toBeInTheDocument()
    expect(screen.queryByText(/already reached the/)).not.toBeInTheDocument()
  })

  it('says the chargeable income is in the 0% band when the tax before rebates is $0, whatever brought it there', () => {
    // $18,000 was under the band's top before any relief.
    renderSummary({ monthlySalary: 1_500 })

    expect(screen.getByText('$0.00')).toBeInTheDocument()
    expect(
      screen.getByText('in tax for YA2027. Your chargeable income is $20,000 or less.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Every extra \$1 of tax relief/)).not.toBeInTheDocument()
  })

  it('reads the relief cap from the rules prop it is given', () => {
    const customRules: YearRules = { ...rules, reliefCap: 30_000 }
    renderSummary({ monthlySalary: 10_000, annualBonus: 30_000, otherReliefs: 15_000 }, customRules)

    expect(screen.getByText(/You've already reached the \$30,000 relief cap\./)).toBeInTheDocument()
  })
})
