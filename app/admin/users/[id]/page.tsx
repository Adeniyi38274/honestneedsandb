import Member from '@/components/admin/Member'

export const metadata = { title: 'Member' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Member id={(await params).id} />
}
