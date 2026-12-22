import { useState } from 'react'
import { estimateEmployeeCpf } from '@/domain/cpf/contributions'
import { roundToCents } from '@/domain/money'
import { MONTHS_IN_YEAR, monthsWorked } from '@/domain/months'
import { formatSGD } from '@/lib/format'
import { FormSection } from './FormSection'
import { IntegerInput } from './IntegerInput'
import { MoneyInput } from './MoneyInput'
import { OptionalMoneyInput } from './OptionalMoneyInput'
import { SegmentedField } from './SegmentedField'
import type { FormSectionProps } from './types'

type SalaryPeriod = 'month' | 'year'

const PERIOD_OPTIONS: { value: SalaryPeriod; label: string }[] = [
  { value: 'month', label: 'per month' },
  { value: 'year', label: 'per year' },
]

export function IncomeSection({ profile, update, rules }: FormSectionProps) {
  const [period, setPeriod] = useState<SalaryPeriod>('month')

  const months = monthsWorked(profile.monthsEmployed)
  // The profile keeps the monthly salary exactly (a yearly amount over 12 months has no exact
  // cents), so the months add back up to the yearly amount, to the cent.
  const annualSalary = roundToCents(profile.monthlySalary * months)

  // When the salary is entered per year, the yearly total is what the person gave us: a change in
  // the months employed changes the monthly salary, not the total.
  const setMonthsEmployed = (monthsEmployed: number | null) => {
    if (period === 'year') {
      update({ monthsEmployed, monthlySalary: annualSalary / monthsWorked(monthsEmployed) })
    } else {
      update({ monthsEmployed })
    }
  }

  const cpfEstimate = estimateEmployeeCpf(profile, rules.cpf, rules.incomeYear).total

  return (
    <FormSection id="income" title="Your income">
      <SegmentedField
        id="salary-period"
        label="Enter your salary"
        data={PERIOD_OPTIONS}
        value={period}
        onChange={setPeriod}
      />
      {period === 'month' ? (
        <MoneyInput
          id="monthly-salary"
          label="Monthly salary"
          help="Gross monthly salary before CPF, excluding bonuses."
          placeholder="e.g. 6,000"
          value={profile.monthlySalary}
          onChange={(monthlySalary) => update({ monthlySalary })}
        />
      ) : (
        <MoneyInput
          id="annual-salary"
          label="Annual salary"
          help={`Total gross salary for ${rules.incomeYear} before CPF, excluding bonuses.`}
          placeholder="e.g. 72,000"
          value={annualSalary}
          onChange={(annual) => update({ monthlySalary: annual / months })}
        />
      )}
      <IntegerInput
        id="months-employed"
        label="Months employed"
        help={`Number of months worked in ${rules.incomeYear}. Leave blank if you worked the full year.`}
        placeholder={String(MONTHS_IN_YEAR)}
        value={profile.monthsEmployed}
        onChange={setMonthsEmployed}
        onClear={() => setMonthsEmployed(null)}
        min={1}
        max={MONTHS_IN_YEAR}
      />
      <MoneyInput
        id="annual-bonus"
        label="Annual bonus"
        help="Total AWS, performance bonuses and other variable pay for the year."
        placeholder="e.g. 12,000"
        value={profile.annualBonus}
        onChange={(annualBonus) => update({ annualBonus })}
      />
      {profile.residency === 'citizen-pr' && (
        <OptionalMoneyInput
          id="employee-cpf"
          label="Actual employee CPF (optional)"
          help="Only your own employee CPF contribution for the year (from your payslips, not your employer's share). Leave blank to use the estimate."
          placeholder={
            cpfEstimate > 0 ? `Estimated: ${formatSGD(cpfEstimate)}` : 'Estimated from your salary'
          }
          value={profile.cpfOverride}
          onChange={(cpfOverride) => update({ cpfOverride })}
        />
      )}
    </FormSection>
  )
}
