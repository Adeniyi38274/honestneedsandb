import { Ticket } from '@/components/admin/Support'

export const metadata = { title: 'Support message' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Ticket id={(await params).id} />
}
