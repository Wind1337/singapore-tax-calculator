import { useEffect, useState } from 'react'
import { Button, Text, VisuallyHidden } from '@mantine/core'
import { useReducedMotion } from '@mantine/hooks'
import { SAVINGS_HEADING_ID, SAVINGS_SECTION_ID } from '@/components/optimizer/anchors'
import type { TaxBreakdown } from '@/domain/results'
import { formatSGD } from '@/lib/format'
import { TAX_SUMMARY_ID } from './anchors'
import classes from './TaxBar.module.css'

interface TaxBarProps {
  breakdown: TaxBreakdown
  /** The tax after the person's plan, when they have one. */
  planned: TaxBreakdown | null
}

/**
 * A slim bar at the bottom of the screen with the tax, shown while the tax summary is out of
 * view (it is the only thing that follows the person down the page). With a plan it also says what
 * the tax would be.
 */
export function TaxBar({ breakdown, planned }: TaxBarProps) {
  const reduceMotion = useReducedMotion()
  // Without a way to tell, the bar is always there. With one, the summary is taken to be in view
  // until the browser says otherwise, so the bar does not flash up on a page that starts at it.
  const [summaryInView, setSummaryInView] = useState(() => typeof IntersectionObserver !== 'undefined')

  useEffect(() => {
    const summary = document.getElementById(TAX_SUMMARY_ID)
    if (!summary || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => {
      // The last entry is the latest report.
      setSummaryInView(entries[entries.length - 1].isIntersecting)
    })
    observer.observe(summary)
    return () => observer.disconnect()
  }, [])

  if (summaryInView) return null

  function scrollToSavings() {
    const section = document.getElementById(SAVINGS_SECTION_ID)
    if (!section) return
    section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    // Keyboard and screen reader users land where the page now is.
    document.getElementById(SAVINGS_HEADING_ID)?.focus({ preventScroll: true })
  }

  return (
    <div className={classes.bar}>
      <div className={classes.inner}>
        <Text fw={600}>
          Tax {formatSGD(breakdown.netTax)}
          {planned && (
            <span className={classes.planned}>
              {' '}
              {/* The arrow is for the eyes; a screen reader gets the words instead. */}
              <span aria-hidden="true">→</span> <VisuallyHidden>would become</VisuallyHidden>{' '}
              {formatSGD(planned.netTax)} with your plan
            </span>
          )}
        </Text>
        <Button className={classes.button} onClick={scrollToSavings}>
          See savings
        </Button>
      </div>
    </div>
  )
}
