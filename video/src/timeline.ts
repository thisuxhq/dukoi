import { FPS } from './theme.ts'

// Scene start times in seconds, lined up with the voiceover. Change these when the voiceover changes.
export const scenes = {
  drawer: 0,
  compare: 5.0,
  dukoi: 12.5,
  pair: 17.0,
  deploy: 22.0,
  alive: 29.5,
  end: 37.5,
} as const

export const DURATION = 46

export type SceneName = keyof typeof scenes

const order = Object.keys(scenes) as SceneName[]

export function sceneFrames(name: SceneName) {
  const start = scenes[name]
  const next = order[order.indexOf(name) + 1]
  const end = next ? scenes[next] : DURATION
  return { from: Math.round(start * FPS), durationInFrames: Math.round((end - start) * FPS) }
}

export const sec = (s: number) => Math.round(s * FPS)
