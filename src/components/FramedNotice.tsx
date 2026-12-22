import { Anchor, Text } from '@mantine/core'
import classes from './FramedNotice.module.css'

/**
 * Shown instead of the calculator when another page holds this one in a frame. A page on the same
 * host (GitHub Pages shares one with the owner's other sites) could otherwise embed it and sit
 * over the form. The link reads `document.URL`, so nothing in the source touches the address bar
 * (the privacy guard bans that).
 */
export function FramedNotice() {
  return (
    <div className={classes.notice}>
      <Text maw="68ch">
        For your security, this calculator can't run embedded in another site.{' '}
        <Anchor href={document.URL} target="_blank" rel="noreferrer">
          Open in a new tab
        </Anchor>
      </Text>
    </div>
  )
}
