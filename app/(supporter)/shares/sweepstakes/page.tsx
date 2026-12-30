import { redirect } from 'next/navigation'

/** The draw has one page now. This address stays for old links. */
export default function Page(): never {
  redirect('/sweepstakes')
}
