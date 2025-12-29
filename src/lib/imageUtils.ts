/**
 * Image utilities for compression, upload, and handling
 */

export interface ImageUploadResult {
  src: string
  width?: number
  height?: number
  size: number
}

/**
 * Compress image if larger than threshold (2MB)
 * @param file Image file to compress
 * @param maxSizeMB Maximum size in MB before compression (default: 2)
 * @param quality Compression quality 0-1 (default: 0.85)
 * @returns Compressed image as base64 string
 */
export async function compressImage(
  file: File,
  maxSizeMB: number = 2,
  quality: number = 0.85
): Promise<ImageUploadResult> {
  const maxSizeBytes = maxSizeMB * 1024 * 1024

  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const img = new Image()

      img.onload = () => {
        const canvas = document.createElement('canvas')
        let { width, height } = img

        // If file is under threshold and not too large, return original
        if (file.size <= maxSizeBytes && width <= 2000 && height <= 2000) {
          resolve({
            src: e.target?.result as string,
            width,
            height,
            size: file.size,
          })
          return
        }

        // Calculate new dimensions if image is too large
        const maxDimension = 2000
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = (height / width) * maxDimension
            width = maxDimension
          } else {
            width = (width / height) * maxDimension
            height = maxDimension
          }
        }

        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Failed to get canvas context'))
          return
        }

        ctx.drawImage(img, 0, 0, width, height)

        // Convert to base64 with compression
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'))
              return
            }

            const compressedReader = new FileReader()
            compressedReader.onload = (event) => {
              resolve({
                src: event.target?.result as string,
                width,
                height,
                size: blob.size,
              })
            }
            compressedReader.onerror = () => reject(new Error('Failed to read compressed image'))
            compressedReader.readAsDataURL(blob)
          },
          file.type,
          quality
        )
      }

      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = e.target?.result as string
    }

    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

/**
 * Validate image file
 * @param file File to validate
 * @param maxSizeMB Maximum file size in MB (default: 10)
 * @returns Validation result
 */
export function validateImageFile(
  file: File,
  maxSizeMB: number = 10
): { valid: boolean; error?: string } {
  const validTypes = [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/gif',
    'image/webp',
    'image/svg+xml',
  ]

  if (!validTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Formato no soportado. Use: PNG, JPG, JPEG, GIF, WebP, SVG`,
    }
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `El archivo es demasiado grande. Máximo: ${maxSizeMB}MB`,
    }
  }

  return { valid: true }
}

/**
 * Handle image paste from clipboard
 * @param event Clipboard event
 * @returns Image file or null
 */
export function getImageFromClipboard(event: ClipboardEvent): File | null {
  const items = event.clipboardData?.items
  if (!items) return null

  for (let i = 0; i < items.length; i++) {
    if (items[i].type.indexOf('image') !== -1) {
      return items[i].getAsFile()
    }
  }

  return null
}

/**
 * Parse YouTube URL to get video ID
 */
export function parseYouTubeUrl(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/,
    /youtube\.com\/embed\/([^&\s]+)/,
    /youtube\.com\/v\/([^&\s]+)/,
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }

  return null
}

/**
 * Parse Vimeo URL to get video ID
 */
export function parseVimeoUrl(url: string): string | null {
  const pattern = /vimeo\.com\/(?:video\/)?(\d+)/
  const match = url.match(pattern)
  return match ? match[1] : null
}

/**
 * Check if URL is a video URL
 */
export function isVideoUrl(url: string): {
  isVideo: boolean
  platform?: 'youtube' | 'vimeo' | 'local'
} {
  if (parseYouTubeUrl(url)) {
    return { isVideo: true, platform: 'youtube' }
  }
  if (parseVimeoUrl(url)) {
    return { isVideo: true, platform: 'vimeo' }
  }
  if (url.match(/\.(mp4|webm|ogg)$/i)) {
    return { isVideo: true, platform: 'local' }
  }
  return { isVideo: false }
}
