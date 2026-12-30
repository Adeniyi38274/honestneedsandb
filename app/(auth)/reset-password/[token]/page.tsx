import ResetPassword from '@/components/auth/ResetPassword'

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <ResetPassword token={decodeURIComponent((await params).token)} />
}
