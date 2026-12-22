import type { TaxProfile } from '@/domain/profile'
import type { YearRules } from '@/domain/rules'
import { daysUntil, formatDate } from '@/lib/dates'
import classes from './DeadlineBanner.module.css'

interface DeadlineBannerProps {
  rules: YearRules
  /** Foreigners cannot make CPF top-ups, so the strip leaves them out. */
  residency: TaxProfile['residency']
  /** Today in Singapore, as an ISO date. */
  today: string
}

/** The deadline strip: the one place orange is used. */
export function DeadlineBanner({ rules, residency, today }: DeadlineBannerProps) {
  const date = formatDate(rules.contributionDeadline)
  const days = daysUntil(rules.contributionDeadline, today)

  let text: string
  if (days < 0) {
    text = `The ${date} deadline for YA${rules.ya} has passed. The savings below only show what you could have saved.`
  } else {
    const lead = days === 0 ? 'Last day' : `${days} ${days === 1 ? 'day' : 'days'} left`
    text =
      residency === 'foreigner'
        ? `${lead} to contribute to SRS for YA${rules.ya} (by ${date}). Banks may set earlier cut-off dates.`
        : `${lead} to make SRS contributions or CPF top-ups for YA${rules.ya} (by ${date}). Banks may set earlier SRS cut-offs, and CPF must receive your top-up by the deadline.`
  }

  return (
    <div className={classes.banner} role="note" aria-label="Contribution deadline">
      <p className={classes.text}>{text}</p>
    </div>
  )
}
