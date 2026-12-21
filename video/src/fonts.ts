import { loadFont } from '@remotion/fonts'
import { staticFile } from 'remotion'

const faces = [
  ['Nunito', 600, 'nunito-latin-600-normal.woff2'],
  ['Nunito', 700, 'nunito-latin-700-normal.woff2'],
  ['Nunito', 800, 'nunito-latin-800-normal.woff2'],
  ['Geist Mono', 400, 'geist-mono-latin-400-normal.woff2'],
  ['Geist Mono', 500, 'geist-mono-latin-500-normal.woff2'],
] as const

export function loadFonts() {
  return Promise.all(
    faces.map(([family, weight, file]) =>
      loadFont({ family, weight: String(weight), url: staticFile(`fonts/${file}`) }),
    ),
  )
}
