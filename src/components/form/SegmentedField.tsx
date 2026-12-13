import { Input, SegmentedControl } from '@mantine/core'
import type { SegmentedControlItem, SegmentedControlProps } from '@mantine/core'
import classes from './SegmentedField.module.css'

export interface SegmentedFieldProps<Value extends string | number> {
  id: string
  label: string
  help?: string
  data: SegmentedControlItem<Value>[]
  value: Value
  onChange: (value: Value) => void
  /** Stretch the segments across the width of the field. */
  fullWidth?: boolean
  classNames?: SegmentedControlProps['classNames']
}

/** A labelled `SegmentedControl`: the label and help text name the radio group. */
export function SegmentedField<Value extends string | number>({
  id,
  label,
  help,
  data,
  value,
  onChange,
  fullWidth,
  classNames,
}: SegmentedFieldProps<Value>) {
  return (
    <Input.Wrapper
      id={id}
      label={label}
      description={help}
      labelElement="div"
      size="md"
      classNames={{ label: classes.label }}
    >
      <SegmentedControl<Value>
        data={data}
        value={value}
        onChange={onChange}
        fullWidth={fullWidth}
        classNames={classNames}
        aria-labelledby={`${id}-label`}
        aria-describedby={help ? `${id}-description` : undefined}
        mt={4}
      />
    </Input.Wrapper>
  )
}
