import { Accordion, Anchor, Stack, Text } from '@mantine/core'
import { repoUrl } from '@/lib/repo-url'
import accordion from '@/components/accordion.module.css'

/** Answers "can I trust this with my numbers?" in three short paragraphs. */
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
              Nothing you enter is saved or sent anywhere. All calculations happen while the tab is
              open, and everything clears when you close or refresh the page. There's no server or
              tracking, and the page's security policy blocks outside connections.
            </Text>
            <Text>
              {url ? (
                <Anchor href={url} target="_blank" rel="noreferrer">
                  The source code
                </Anchor>
              ) : (
                'The source code'
              )}{' '}
              is public if you'd like to check how it works yourself.
            </Text>
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  )
}
