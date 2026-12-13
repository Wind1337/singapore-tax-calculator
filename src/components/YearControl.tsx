import { SegmentedControl, Text } from '@mantine/core'
import type { YearOfAssessment, YearRules } from '@/domain/rules'
import classes from './YearControl.module.css'

interface YearControlProps {
  /** The years worth offering, oldest first (`offeredYears()`). */
  years: readonly YearOfAssessment[]
  /** The rules of the year being shown. */
  rules: YearRules
  onChange: (ya: YearOfAssessment) => void
}

/**
 * Says which year the figures are for. With a single year to offer that is a plain sentence; the
 * two-option switch appears only when the earlier year's tax rules differ and so are worth
 * comparing.
 */
export function YearControl({ years, rules, onChange }: YearControlProps) {
  if (years.length < 2) {
    return (
      <Text className={classes.year} c="dimmed" size="sm">
        {`For YA${rules.ya} (income earned in ${rules.incomeYear})`}
      </Text>
    )
  }

  return (
    <div className={classes.year}>
      <SegmentedControl
        aria-label="Year of Assessment"
        aria-describedby="year-help"
        data={years.map((ya) => ({ value: ya, label: `YA${ya}` }))}
        value={rules.ya}
        onChange={onChange}
      />
      <Text id="year-help" size="sm" c="dimmed">
        Income earned in {rules.incomeYear}
      </Text>
    </div>
  )
}
