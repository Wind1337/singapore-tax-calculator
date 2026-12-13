import type { ReactNode } from 'react'
import { Stack, Title } from '@mantine/core'
import classes from './FormSection.module.css'

interface SectionShellProps {
  /** Used for the heading's id, which names the `<section>`. */
  id: string
  title: string
  /** Space between the section's fields (and, in Family, between its groups of fields). */
  gap?: 'md' | 'xl'
  children: ReactNode
}

/** One unboxed part of the form: a heading, then its fields, divided from the next by a rule. */
export function FormSection({ id, title, gap = 'md', children }: SectionShellProps) {
  const headingId = `${id}-heading`
  return (
    <section aria-labelledby={headingId} className={classes.section}>
      <Title order={2} id={headingId} mb="md">
        {title}
      </Title>
      <Stack gap={gap}>{children}</Stack>
    </section>
  )
}
