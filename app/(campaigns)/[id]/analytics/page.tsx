import { redirect } from 'next/navigation'

/** An old address for a campaign's results. */
export default async function OldAnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/campaigns/${encodeURIComponent((await params).id)}/analytics`)
}
