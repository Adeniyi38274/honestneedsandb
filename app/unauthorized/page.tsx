import { Lock } from 'lucide-react'
import StatePage from '@/components/StatePage'
import Button from '@/components/ui/Button'

export const metadata = {
  title: 'No access',
  description: 'Your account does not have access to this page.',
}

export default function UnauthorizedPage() {
  return (
    <StatePage
      sign={<Lock />}
      title="This page isn’t open to your account"
      actions={
        <>
          <Button as="link" href="/campaigns" size="lg">
            Browse campaigns
          </Button>
          <Button as="link" href="/discover" size="lg" variant="outline">
            Go to your feed
          </Button>
        </>
      }
    >
      <p>Some areas are only for campaign creators or the Honest Need team. If you think you should have access, tell us and we will look into it.</p>
    </StatePage>
  )
}
