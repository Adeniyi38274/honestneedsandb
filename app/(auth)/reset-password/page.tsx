import ResetPassword from '@/components/auth/ResetPassword'

/** The address in the reset email: the server builds it as /reset-password?token=…. */
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams
  return <ResetPassword token={(Array.isArray(token) ? token[0] : token) ?? ''} />
}
