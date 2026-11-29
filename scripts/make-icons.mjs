/* ==========================================================================
   Genera le icone PNG dell'app senza dipendenze: zlib e qualche pixel.
   Disegno: tre barre, come quelle del volume. Niente marchi, niente testo.
   Uso: npm run icons
   ========================================================================== */

import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = resolve(HERE, '..', 'public')

const ACCENT = [0, 122, 255]
const WHITE = [255, 255, 255]
const SUPERSAMPLE = 4

/* --- PNG ----------------------------------------------------------------- */

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  return table
})()

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

function encodePng(width, height, rgb) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bit depth
  header[9] = 2 // colore: RGB
  const raw = Buffer.alloc((width * 3 + 1) * height)
  let offset = 0
  for (let y = 0; y < height; y += 1) {
    raw[offset] = 0 // nessun filtro
    offset += 1
    rgb.copy(raw, offset, y * width * 3, (y + 1) * width * 3)
    offset += width * 3
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/* --- Disegno ------------------------------------------------------------- */

function insideRoundedRect(px, py, x, y, w, h, r) {
  if (px < x || px > x + w || py < y || py > y + h) return false
  const radius = Math.min(r, w / 2, h / 2)
  const cx = Math.min(Math.max(px, x + radius), x + w - radius)
  const cy = Math.min(Math.max(py, y + radius), y + h - radius)
  const dx = px - cx
  const dy = py - cy
  return dx * dx + dy * dy <= radius * radius
}

/**
 * Tre barre di altezza crescente, centrate.
 * `inset` lascia aria intorno: serve all'icona maskable.
 */
function drawIcon(size, inset) {
  const big = size * SUPERSAMPLE
  const pixels = Buffer.alloc(big * big * 3)

  const box = big * (1 - inset * 2)
  const left = big * inset
  const barWidth = box * 0.18
  const gap = (box - barWidth * 3) / 2
  const heights = [0.46, 0.72, 1]

  for (let y = 0; y < big; y += 1) {
    for (let x = 0; x < big; x += 1) {
      let colour = ACCENT
      for (let i = 0; i < 3; i += 1) {
        const barHeight = box * heights[i]
        const barX = left + i * (barWidth + gap)
        const barY = left + box - barHeight
        if (insideRoundedRect(x + 0.5, y + 0.5, barX, barY, barWidth, barHeight, barWidth / 2)) {
          colour = WHITE
          break
        }
      }
      const at = (y * big + x) * 3
      pixels[at] = colour[0]
      pixels[at + 1] = colour[1]
      pixels[at + 2] = colour[2]
    }
  }

  // Media dei sottopixel: bordi morbidi senza librerie grafiche.
  const out = Buffer.alloc(size * size * 3)
  const area = SUPERSAMPLE * SUPERSAMPLE
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0
      let g = 0
      let b = 0
      for (let sy = 0; sy < SUPERSAMPLE; sy += 1) {
        for (let sx = 0; sx < SUPERSAMPLE; sx += 1) {
          const at = ((y * SUPERSAMPLE + sy) * big + (x * SUPERSAMPLE + sx)) * 3
          r += pixels[at]
          g += pixels[at + 1]
          b += pixels[at + 2]
        }
      }
      const at = (y * size + x) * 3
      out[at] = Math.round(r / area)
      out[at + 1] = Math.round(g / area)
      out[at + 2] = Math.round(b / area)
    }
  }
  return encodePng(size, size, out)
}

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#007aff"/>
  <g fill="#fff">
    <rect x="13" y="33" width="10" height="18" rx="5"/>
    <rect x="27" y="25" width="10" height="26" rx="5"/>
    <rect x="41" y="13" width="10" height="38" rx="5"/>
  </g>
</svg>
`

mkdirSync(PUBLIC_DIR, { recursive: true })

const files = [
  ['icon-192.png', drawIcon(192, 0.22)],
  ['icon-512.png', drawIcon(512, 0.22)],
  ['icon-1024.png', drawIcon(1024, 0.22)],
  ['icon-maskable-512.png', drawIcon(512, 0.3)],
  ['apple-touch-icon.png', drawIcon(180, 0.22)],
  ['favicon.svg', Buffer.from(FAVICON, 'utf8')],
]

for (const [name, data] of files) {
  writeFileSync(resolve(PUBLIC_DIR, name), data)
  console.log(`${name}  ${(data.length / 1024).toFixed(1)} kB`)
}
