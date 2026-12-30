import { Check } from '@/components/admin/Checks'

export const metadata = { title: 'ID check' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Check id={(await params).id} />
}
