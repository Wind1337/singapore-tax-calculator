import { taxSavedAt } from '@/domain/optimizer/savings-curve'
import type { SavingsCurve } from '@/domain/results'
import { formatCentsPerDollar, formatSGDAuto } from '@/lib/format'
import classes from './SavingsSegments.module.css'

/**
 * What each part of the contribution saves, in words. This list is the text alternative to the
 * chart, so it carries everything the chart's labels do.
 */
export function SavingsSegments({ curve }: { curve: SavingsCurve }) {
  if (curve.maxContribution === 0) {
    return (
      <ul className={classes.list}>
        <li>No contribution room left this year.</li>
      </ul>
    )
  }

  return (
    <ul className={classes.list}>
      {curve.segments.map((segment, index) => {
        if (segment.savingPerDollar === 0) {
          return (
            <li key={segment.from}>
              {`Above ${formatSGDAuto(segment.from)}, additional contributions won't save any more tax this year.`}
            </li>
          )
        }
        const saved = taxSavedAt(curve, segment.to) - taxSavedAt(curve, segment.from)
        const which = index === 0 ? 'first' : 'next'
        return (
          <li key={segment.from}>
            {`The ${which} ${formatSGDAuto(segment.to - segment.from)} saves ${formatCentsPerDollar(segment.savingPerDollar)} per $1 (${formatSGDAuto(saved)}).`}
          </li>
        )
      })}
    </ul>
  )
}
