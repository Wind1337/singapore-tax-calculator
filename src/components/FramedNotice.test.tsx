import { describe, expect, it } from 'vitest'
import { render, screen } from '@/test/render'
import { FramedNotice } from './FramedNotice'

describe('FramedNotice', () => {
  it('says the calculator cannot run embedded in another site', () => {
    render(<FramedNotice />)
    expect(
      screen.getByText("For your security, this calculator can't run embedded in another site."),
    ).toBeInTheDocument()
  })

  it('links to this page in a new tab, without sending a referrer', () => {
    render(<FramedNotice />)
    const link = screen.getByRole('link', { name: 'Open in a new tab' })
    expect(link).toHaveAttribute('href', document.URL)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noreferrer'))
  })

  it('has no heading and shows nothing of the calculator', () => {
    render(<FramedNotice />)
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })
})
