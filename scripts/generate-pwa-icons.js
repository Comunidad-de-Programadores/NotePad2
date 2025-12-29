// Script to generate placeholder PWA icons
// This creates simple SVG-based icons that can be replaced with proper designs later

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const sizes = [72, 96, 128, 144, 152, 192, 384, 512]
const iconsDir = path.join(__dirname, '..', 'public', 'icons')

// Create icons directory if it doesn't exist
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true })
}

// Generate SVG icon template
const generateSVG = (size) => {
  return `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0066ff;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#4d9fff;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${size * 0.2}" fill="url(#grad)"/>
  <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="${size * 0.4}" font-weight="bold" fill="white" text-anchor="middle" dominant-baseline="middle">N2</text>
</svg>`
}

// Note: In a real implementation, you would use a library like 'sharp' to convert SVG to PNG
// For now, we'll just create SVG files as placeholders
sizes.forEach(size => {
  const svg = generateSVG(size)
  const filename = path.join(iconsDir, `icon-${size}x${size}.svg`)
  fs.writeFileSync(filename, svg)
  console.log(`Created ${filename}`)
})

console.log('\nPlaceholder icons created!')
console.log('Note: For production, convert these SVG files to PNG using a tool like:')
console.log('  - https://cloudconvert.com/svg-to-png')
console.log('  - ImageMagick: convert icon.svg -resize 192x192 icon-192x192.png')
console.log('  - Or use sharp library in Node.js')
