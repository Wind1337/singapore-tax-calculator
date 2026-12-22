import type { YearRules } from '@/domain/rules'
import { daysUntil, formatDate } from '@/lib/dates'
import classes from './DeadlineBanner.module.css'

interface DeadlineBannerProps {
  rules: YearRules
  /** Today in Singapore, as an ISO date. */
  today: string
}

/** The deadline strip: the one place orange is used. */
export function DeadlineBanner({ rules, today }: DeadlineBannerProps) {
  const date = formatDate(rules.contributionDeadline)
  const days = daysUntil(rules.contributionDeadline, today)

  let text: string
  if (days < 0) {
    text = `The ${date} deadline for YA${rules.ya} has passed. The savings below are a what-if.`
  } else {
    const lead = days === 0 ? 'Last day' : `${days} ${days === 1 ? 'day' : 'days'} left`
    text = `${lead}: SRS contributions and CPF top-ups made by ${date} count for YA${rules.ya}. Banks may set an earlier SRS cut-off, and your CPF top-up must reach CPF by then.`
  }

  return (
    <div className={classes.banner} role="note" aria-label="Contribution deadline">
      <p className={classes.text}>{text}</p>
    </div>
  )
}
