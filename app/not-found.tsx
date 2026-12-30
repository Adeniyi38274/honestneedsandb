import StatePage from '@/components/StatePage'
import Button from '@/components/ui/Button'

export const metadata = {
  title: 'Page not found',
  description: 'The page you are looking for could not be found.',
}

export default function NotFound() {
  return (
    <StatePage
      sign={<strong>404</strong>}
      title="This page isn't here"
      actions={
        <>
          <Button as="link" href="/campaigns" size="lg">
            Browse campaigns
          </Button>
          <Button as="link" href="/" size="lg" variant="outline">
            Go home
          </Button>
        </>
      }
    >
      <p>It may have moved, or the campaign may have ended. Campaigns that need help today are one step away.</p>
    </StatePage>
  )
}
