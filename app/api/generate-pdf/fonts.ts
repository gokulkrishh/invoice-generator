import type { FontInput } from 'bloodpdf'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = (file: string) => readFileSync(join(process.cwd(), 'app/api/generate-pdf/fonts', file))

// bloodpdf only accepts TrueType (.ttf) fonts, not woff2
export const FONTS = [
  { family: 'Geist', weight: 400, data: read('Geist-Regular.ttf') },
  { family: 'Geist', weight: 600, data: read('Geist-SemiBold.ttf') },
  // Subset to Latin, Greek, Cyrillic and currency symbols
  { family: 'Noto Sans', weight: 400, data: read('NotoSans-Regular.ttf') },
  { family: 'Noto Sans', weight: 600, data: read('NotoSans-SemiBold.ttf') },
] satisfies FontInput[]

/** Returns a lookup for the characters a font can draw, read from its format 4 (BMP) `cmap` table. */
function readCoverage(font: Buffer): (codePoint: number) => boolean {
  let cmap = 0
  for (let i = 0, record = 12; i < font.readUInt16BE(4); i++, record += 16) {
    if (font.toString('latin1', record, record + 4) === 'cmap') cmap = font.readUInt32BE(record + 8)
  }

  for (let i = 0; cmap && i < font.readUInt16BE(cmap + 2); i++) {
    const table = cmap + font.readUInt32BE(cmap + 4 + i * 8 + 4)
    if (font.readUInt16BE(table) !== 4) continue

    const segmentBytes = font.readUInt16BE(table + 6)
    const ranges: [number, number][] = []
    for (let offset = 0; offset < segmentBytes; offset += 2) {
      const end = font.readUInt16BE(table + 14 + offset)
      const start = font.readUInt16BE(table + 16 + segmentBytes + offset)
      if (start !== 0xffff) ranges.push([start, end])
    }
    return (codePoint) => ranges.some(([start, end]) => codePoint >= start && codePoint <= end)
  }

  throw new Error('Font has no format 4 cmap table')
}

const inGeist = readCoverage(FONTS[0].data)
const inNoto = readCoverage(FONTS[2].data)

/** Drops invisible characters, which bloodpdf would draw as boxes or marks, and normalizes line breaks and spaces. */
export function cleanText(text: string): string {
  return text
    .replace(/\r\n?|[\u2028\u2029]/g, '\n')
    .replace(/[\t\u1680\u3000]/g, ' ')
    .replace(/(?!\n)[\p{Cc}\p{Cf}\p{Variation_Selector}]/gu, '')
}

export type TextRun = { text: string; fallback: boolean }

/**
 * bloodpdf draws a box for a character missing from the current font instead of trying the next font-family,
 * so text has to be split into runs that each use a font which has the characters.
 */
export function splitByFont(text: string): TextRun[] {
  const runs: TextRun[] = []
  for (const char of text) {
    const codePoint = char.codePointAt(0)!
    const fallback = !inGeist(codePoint) && inNoto(codePoint)
    const last = runs.at(-1)
    if (last?.fallback === fallback) last.text += char
    else runs.push({ text: char, fallback })
  }
  return runs
}

/** Characters that neither font can draw, e.g. CJK, Arabic, Indic scripts and emoji. */
export function findUnsupportedCharacters(text: string): string[] {
  return [...new Set(text)].filter((char) => {
    const codePoint = char.codePointAt(0)!
    return !/[\s\p{Cf}\p{Cc}\p{M}]/u.test(char) && !inGeist(codePoint) && !inNoto(codePoint)
  })
}
