import { FPS } from './theme.ts'

// Scene start times in seconds, lined up with the voiceover. Change these when the voiceover changes.
export const scenes = {
  drawer: 0,
  compare: 5.5,
  dukoi: 13.7,
  pair: 18.7,
  deploy: 23.3,
  alive: 29.5,
  end: 37.1,
} as const

export const DURATION = 43.6

export type SceneName = keyof typeof scenes

const order = Object.keys(scenes) as SceneName[]

export function sceneFrames(name: SceneName) {
  const start = scenes[name]
  const next = order[order.indexOf(name) + 1]
  const end = next ? scenes[next] : DURATION
  return { from: Math.round(start * FPS), durationInFrames: Math.round((end - start) * FPS) }
}

export const sec = (s: number) => Math.round(s * FPS)
