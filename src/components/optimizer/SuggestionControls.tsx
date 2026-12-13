import { useState } from 'react'
import { Button, Text, Title } from '@mantine/core'
import { SegmentedField } from '@/components/form/SegmentedField'
import type { LeverValues } from '@/domain/optimizer/levers'
import { recommendContributions } from '@/domain/optimizer/recommend'
import type { RecommendOptions } from '@/domain/optimizer/recommend'
import type { LeverCapacity, SavingsCurve } from '@/domain/results'
import classes from './SuggestionControls.module.css'

interface SuggestionControlsProps {
  capacity: LeverCapacity
  curve: SavingsCurve
  /** A family top-up already chosen, in SGD. It counts towards the suggested total (default 0). */
  familyAmount?: number
  /** Called with the suggested amounts when the person presses "Use suggestion". */
  onApply: (suggestion: LeverValues) => void
}

const GOALS: { value: RecommendOptions['goal']; label: string }[] = [
  { value: 'most-saved', label: 'Most tax saved' },
  { value: 'best-rate', label: 'Best rate per $1' },
]

const PRIORITIES: { value: RecommendOptions['priority']; label: string }[] = [
  { value: 'cpf-first', label: 'Guaranteed return (CPF first)' },
  { value: 'srs-first', label: 'Flexibility (SRS first)' },
]

/**
 * Lets the person pick a goal and which of their own levers to fill first, then fills the
 * sliders with a suggestion. The choices only take effect when the button is pressed.
 */
export function SuggestionControls({
  capacity,
  curve,
  familyAmount = 0,
  onApply,
}: SuggestionControlsProps) {
  const [goal, setGoal] = useState<RecommendOptions['goal']>('most-saved')
  const [priority, setPriority] = useState<RecommendOptions['priority']>('cpf-first')
  // With only one of SRS and the person's own CPF top-up to put money into, there is no order.
  const hasOrder = capacity.srs > 0 && capacity.cpfSelf > 0

  return (
    <div className={classes.suggestion}>
      <Title order={3}>Suggest an amount</Title>
      <SegmentedField
        id="suggest-goal"
        label="Aim for"
        help="Most tax saved puts in as much as still lowers your tax. Best rate per $1 stops when the saving per $1 starts to drop."
        data={GOALS}
        value={goal}
        onChange={setGoal}
        fullWidth
        classNames={{ label: classes.segment }}
      />
      {hasOrder && (
        <SegmentedField
          id="suggest-priority"
          label="Put in first"
          data={PRIORITIES}
          value={priority}
          onChange={setPriority}
          fullWidth
          classNames={{ label: classes.segment }}
        />
      )}
      <div className={classes.action}>
        <Button
          onClick={() =>
            onApply(recommendContributions(curve, capacity, { goal, priority, familyAmount }))
          }
        >
          Use suggestion
        </Button>
        <Text size="sm" c="dimmed">
          Family top-ups aren't suggested, because the money goes to someone else. One you've set counts towards the total.
        </Text>
      </div>
    </div>
  )
}
