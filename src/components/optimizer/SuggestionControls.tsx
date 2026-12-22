import { useState } from 'react'
import { Button, Text, Title, useMatches } from '@mantine/core'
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
  // These labels are long: on a phone each option gets a full-width row of its own, so none wraps;
  // on a wider screen they sit side by side, as wide as their text, like the form's controls. The
  // page is never rendered on a server, so read the screen width at once rather than after a frame.
  const orientation = useMatches<'vertical' | 'horizontal'>(
    { base: 'vertical', sm: 'horizontal' },
    { getInitialValueInEffect: false },
  )
  const stacked = orientation === 'vertical'

  return (
    <div className={classes.suggestion}>
      <Title order={3}>Suggest an amount</Title>
      <SegmentedField
        id="suggest-goal"
        label="Goal"
        help="Most tax saved lowers your tax as much as possible. Best rate per $1 stops as soon as your saving per $1 drops."
        data={GOALS}
        value={goal}
        onChange={setGoal}
        orientation={orientation}
        fullWidth={stacked}
        classNames={{ label: classes.segment }}
      />
      {hasOrder && (
        <SegmentedField
          id="suggest-priority"
          label="Priority"
          data={PRIORITIES}
          value={priority}
          onChange={setPriority}
          orientation={orientation}
          fullWidth={stacked}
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
        {capacity.cpfFamily > 0 && (
          <Text size="sm" c="dimmed">
            Family CPF top-ups aren't included in suggestions since the money goes to someone else. Any family top-up you set below is factored into the total.
          </Text>
        )}
      </div>
    </div>
  )
}
