import { permanentRedirect } from 'next/navigation'

/** The monthly draw used to have two staff pages. */
export default function Page() {
  permanentRedirect('/admin/sweepstakes')
}
