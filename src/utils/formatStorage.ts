/**
 * HU-098: Format storage size in bytes to human-readable format
 */
export function formatStorageSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

/**
 * HU-098: Get breakdown of storage by type
 */
export interface StorageBreakdown {
  pages: number
  images: number
  videos: number
  other: number
  total: number
}

export function formatStorageBreakdown(breakdown: StorageBreakdown): string {
  return `Pages: ${formatStorageSize(breakdown.pages)}
Images: ${formatStorageSize(breakdown.images)}
Videos: ${formatStorageSize(breakdown.videos)}
Other: ${formatStorageSize(breakdown.other)}

Total: ${formatStorageSize(breakdown.total)}`
}
