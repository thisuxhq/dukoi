import { Composition } from 'remotion'
import { loadFonts } from './fonts.ts'
import { FPS } from './theme.ts'
import { DURATION } from './timeline.ts'
import { Video } from './Video.tsx'

loadFonts()

export function Root() {
  return (
    <Composition
      id="Dukoi"
      component={Video}
      durationInFrames={DURATION * FPS}
      fps={FPS}
      width={1920}
      height={1080}
    />
  )
}
