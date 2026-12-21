import { Audio } from '@remotion/media'
import { AbsoluteFill, getStaticFiles, Sequence, staticFile } from 'remotion'
import { Alive, POWER_AT } from './scenes/Alive.tsx'
import { Compare } from './scenes/Compare.tsx'
import { Deploy, LIVE_AT, TYPE_AT } from './scenes/Deploy.tsx'
import { Drawer } from './scenes/Drawer.tsx'
import { Dukoi } from './scenes/Dukoi.tsx'
import { End } from './scenes/End.tsx'
import { Pair, TAP_AT } from './scenes/Pair.tsx'
import { color } from './theme.ts'
import { type SceneName, sceneFrames, sec } from './timeline.ts'

// Audio made with ElevenLabs lives in public/audio. A missing file is skipped, so the video still renders.
const have = new Set(getStaticFiles().map((f) => f.name))
function Sound({ file, at = 0, volume = 1 }: { file: string; at?: number; volume?: number }) {
  if (!have.has(`audio/${file}`)) return null
  return (
    <Sequence from={at} layout="none">
      <Audio src={staticFile(`audio/${file}`)} volume={volume} />
    </Sequence>
  )
}

const start = (name: SceneName) => sceneFrames(name).from

const sceneList: [SceneName, () => React.ReactNode][] = [
  ['drawer', Drawer],
  ['compare', Compare],
  ['dukoi', Dukoi],
  ['pair', Pair],
  ['deploy', Deploy],
  ['alive', Alive],
  ['end', End],
]

export function Video() {
  return (
    <AbsoluteFill style={{ background: color.card }}>
      {sceneList.map(([name, Component]) => (
        <Sequence key={name} name={name} {...sceneFrames(name)}>
          <Component />
        </Sequence>
      ))}
      <Sound file="music.mp3" volume={0.16} />
      <Sound file="voiceover.mp3" at={sec(0.3)} />
      <Sound file="whoosh.mp3" at={start('dukoi') - 4} volume={0.35} />
      <Sound file="tap.mp3" at={start('pair') + TAP_AT - 2} volume={0.6} />
      <Sound file="typing.mp3" at={start('deploy') + TYPE_AT} volume={0.35} />
      <Sound file="chime.mp3" at={start('deploy') + LIVE_AT} volume={0.5} />
      <Sound file="whoosh.mp3" at={start('alive') + POWER_AT - 4} volume={0.3} />
      <Sound file="whoosh.mp3" at={start('end') - 4} volume={0.35} />
    </AbsoluteFill>
  )
}
