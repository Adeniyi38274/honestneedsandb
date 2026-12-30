/**
 * QR Code & Flyer Generation Utilities
 * Handles campaign QR code generation and flyer PDF creation
 */

/**
 * Generate campaign QR code URL
 * @param campaignId - Campaign ID
 * @returns Full campaign URL suitable for QR encoding
 */
export const generateCampaignQRUrl = (campaignId: string): string => {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://honestneed.com'
  return `${baseUrl}/campaigns/${campaignId}`
}

/**
 * Download QR code as PNG
 * @param qrElement - QR code canvas element or SVG element
 * @param campaignId - Campaign ID for filename
 */
export const downloadQRCodePNG = async (
  qrElement: HTMLDivElement | null,
  campaignId: string
): Promise<void> => {
  if (!qrElement) {
    throw new Error('QR code element not found')
  }

  try {
    const svg = qrElement.querySelector('svg')
    if (!svg) {
      throw new Error('QR code not found')
    }

    // The code is drawn as SVG, so paint it onto a print-size canvas first.
    const size = 1024
    const source = new XMLSerializer().serializeToString(svg)
    const image = new Image(size, size)
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const paint = canvas.getContext('2d')
    if (!paint) {
      throw new Error('Canvas is not available')
    }
    paint.fillStyle = '#ffffff'
    paint.fillRect(0, 0, size, size)
    paint.imageSmoothingEnabled = false
    paint.drawImage(image, 0, 0, size, size)

    // Convert canvas to blob and download
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `qrcode-${campaignId}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    }, 'image/png')
  } catch (error) {
    console.error('Error downloading QR code:', error)
    throw error
  }
}

/**
 * Download QR code as SVG
 * @param qrElement - QR code container element
 * @param campaignId - Campaign ID for filename
 */
export const downloadQRCodeSVG = async (
  qrElement: HTMLDivElement | null,
  campaignId: string
): Promise<void> => {
  if (!qrElement) {
    throw new Error('QR code element not found')
  }

  try {
    // SVG is already in the DOM, we can directly serialize it
    const svg = qrElement.querySelector('svg') as SVGElement
    if (!svg) {
      throw new Error('SVG element not found in QR code')
    }

    // Clone and serialize SVG
    const svgClone = svg.cloneNode(true) as SVGElement
    const serialized = new XMLSerializer().serializeToString(svgClone)
    const blob = new Blob([serialized], { type: 'image/svg+xml' })

    // Download
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `qrcode-${campaignId}.svg`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Error downloading SVG QR code:', error)
    throw error
  }
}

/**
 * Generate flyer PDF from HTML element
 * @param flyerElement - Flyer container HTML element
 * @param campaignTitle - Campaign title for filename
 */
export const downloadFlyerPDF = async (
  flyerElement: HTMLDivElement | null,
  campaignTitle: string
): Promise<void> => {
  if (!flyerElement) {
    throw new Error('Flyer element not found')
  }

  try {
    // Import jsPDF dynamically to avoid SSR issues
    const { jsPDF } = await import('jspdf')
    const html2canvas = (await import('html2canvas')).default

    // Generate canvas from flyer HTML
    const canvas = await html2canvas(flyerElement as HTMLElement, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    })

    // The flyer is laid out as one US Letter page.
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'in', format: 'letter', compress: true })
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 8.5, 11)

    // Download PDF
    const sanitizedTitle = campaignTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()
    pdf.save(`flyer-${sanitizedTitle}.pdf`)
  } catch (error) {
    console.error('Error generating flyer PDF:', error)
    throw error
  }
}

/**
 * Format campaign URL for QR display
 * @param campaignId - Campaign ID
 * @returns Display-friendly URL
 */
export const getQRDisplayUrl = (campaignId: string): string => {
  return `${process.env.NEXT_PUBLIC_APP_URL || 'honestneed.com'}/campaigns/${campaignId}`
}
