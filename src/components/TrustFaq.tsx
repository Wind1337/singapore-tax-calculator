import { Accordion, Anchor, Stack, Text } from '@mantine/core'
import { repoUrl } from '@/lib/repo-url'
import accordion from '@/components/accordion.module.css'

/** Answers "can I trust this with my numbers?" in four short paragraphs. */
export function TrustFaq() {
  const url = repoUrl()
  return (
    <Accordion order={2} keepMounted={false} transitionDuration={0} classNames={accordion}>
      <Accordion.Item value="trust">
        <Accordion.Control>Why should I trust this with my numbers?</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="sm" maw="68ch">
            <Text>I built this for my own tax planning and shared it in case it helps you too.</Text>
            <Text>
              Nothing you type leaves this page or is saved. There's no server, no account and no
              analytics, and the page's security policy stops it from loading anything except its own
              files. Close the tab and your numbers are gone.
            </Text>
            <Text>
              {url ? (
                <Anchor href={url} target="_blank" rel="noreferrer">
                  The source code
                </Anchor>
              ) : (
                'The source code'
              )}{' '}
              is public, so you can check all of this yourself.
            </Text>
            <Text>If you'd still rather not, that's fine. A spreadsheet works too.</Text>
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  )
}
