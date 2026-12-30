const MAX_MB = 10

/** What a photo picker offers. HEIC is what iPhones save. */
export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'

/** Why a picked file can't be used as a photo, or nothing if it's fine. */
export function photoProblem(file: File): string | undefined {
  // Windows leaves the type of an iPhone HEIC photo blank, so go by its name
  const heic = !file.type && /\.hei[cf]$/i.test(file.name)
  if (!heic && !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)) return 'Choose a photo saved as JPG, PNG, WebP or HEIC.'
  if (file.size > MAX_MB * 1024 * 1024) return `That photo is over ${MAX_MB} MB. Choose a smaller one.`
}
