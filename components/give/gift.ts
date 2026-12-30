import type { Donation } from '@/api/services/donationService'
import type { ReceiptLine } from '@/components/donation/Receipt'
import { cents } from '@/components/studio/data'
import { paymentLabel } from '@/utils/paymentMethods'

export const GIFT_STATE: Record<Donation['status'], string> = { pending: 'Being confirmed', verified: 'Arrived', rejected: 'Not received', refunded: 'Refunded' }

export const wayOf = (d: Donation): string => {
  const m = d.paymentMethod as unknown
  if (!m) return ''
  return paymentLabel(typeof m === 'string' ? m : (m as { type?: string }).type)
}

export const longDay = (at: string) => new Date(at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

export function receiptLines(d: Donation): ReceiptLine[] {
  const lines: ReceiptLine[] = [
    ['You gave', cents(d.amount), true],
    ['On', longDay(d.createdAt)],
  ]
  const way = wayOf(d)
  if (way) lines.push(['By', way])
  // The fee is whatever the server recorded for this gift, never worked out here.
  if (d.platformFee > 0) lines.push(['Honest Need fee', cents(d.platformFee)], ['To the campaign', cents(d.netAmount)])
  return lines
}

/** Saves a one-page record of a gift the creator has confirmed. */
export async function saveReceipt(d: Donation) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const x = 64
  doc.setFillColor(11, 94, 63).rect(0, 0, 612, 118, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(26).setTextColor(255, 255, 255).text('Honest Need', x, 60)
  doc.setFont('helvetica', 'normal').setFontSize(13).text('Record of a gift', x, 84)
  doc.setTextColor(21, 32, 26).setFont('helvetica', 'bold').setFontSize(20)
  const title: string[] = doc.splitTextToSize(d.campaignTitle || 'A campaign', 484)
  doc.text(title, x, 172)
  let y = 172 + title.length * 24 + 18
  const rows = [...receiptLines(d).map(([k, v]) => [k, v]), ['Status', d.verifiedAt ? `Confirmed ${longDay(d.verifiedAt)}` : GIFT_STATE[d.status]], ...(d.donorName ? [['Given by', d.donorName]] : []), ['Reference', d.transactionId]]
  for (const [k, v] of rows) {
    doc.setDrawColor(217, 225, 219).line(x, y - 18, 548, y - 18)
    doc.setFont('helvetica', 'normal').setFontSize(12).setTextColor(77, 90, 82).text(k, x, y)
    doc.setFont('helvetica', 'bold').setTextColor(21, 32, 26).text(doc.splitTextToSize(String(v), 320), 548, y, { align: 'right' })
    y += 34
  }
  doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(77, 90, 82)
  doc.text(doc.splitTextToSize('This is a record of money you sent directly to the person or cause above. It isn’t a tax receipt.'.replace('’', "'"), 484), x, y + 16)
  doc.save(`honest-need-gift-${d.transactionId}.pdf`)
}
