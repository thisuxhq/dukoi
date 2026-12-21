import { interpolate, useCurrentFrame } from 'remotion'
import { Dot, Headline, Icon, Rise, Scene } from '../parts.tsx'
import { color, font } from '../theme.ts'

// "If Android stops your app, Dukoi brings it straight back.
//  And if the power cuts out, the battery keeps it running."
const STOP_AT = 26
const BACK_AT = 78
export const POWER_AT = 108

function Status({ running, label }: { running: boolean; label: string }) {
  return (
    <span
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        fontSize: 38,
        fontWeight: 700,
        color: running ? '#0f7a3f' : color.amber,
      }}
    >
      <Dot tint={running ? color.running : color.restarting} size={20} glow />
      {label}
    </span>
  )
}

function Restart() {
  const frame = useCurrentFrame()
  const spin = interpolate(frame, [STOP_AT + 8, BACK_AT], [0, 720], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const state = frame < STOP_AT ? 'running' : frame < BACK_AT ? 'stopped' : 'back'
  return (
    <>
      <Rise at={0}>
        <Headline size={120}>Back in seconds</Headline>
      </Rise>
      <Rise at={8} style={{ marginTop: 64 }}>
        <div
          style={{
            width: 1100,
            textAlign: 'left',
            borderRadius: 40,
            background: color.canvas,
            padding: '40px 52px',
            display: 'flex',
            alignItems: 'center',
            gap: 32,
          }}
        >
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 96,
              height: 96,
              borderRadius: 28,
              background: color.lavender,
            }}
          >
            <Icon
              name="refresh"
              size={48}
              tint={color.violet}
              style={{ transform: `rotate(${spin}deg)` }}
            />
          </span>
          <span style={{ flex: 1, fontSize: 52, fontWeight: 800, letterSpacing: '-0.03em' }}>
            hono-api
          </span>
          {state === 'running' && <Status running label="Running" />}
          {state === 'stopped' && <Status running={false} label="Stopped by Android" />}
          {state === 'back' && <Status running label="Restarted in 1s" />}
        </div>
      </Rise>
    </>
  )
}

function Battery() {
  const frame = useCurrentFrame() - POWER_AT
  const unplug = interpolate(frame, [26, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const level = interpolate(frame, [40, 110], [80, 79], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  return (
    <>
      <Rise at={POWER_AT}>
        <Headline size={120}>Runs through power cuts</Headline>
      </Rise>
      <Rise at={POWER_AT + 8} style={{ marginTop: 64 }}>
        <div
          style={{
            width: 1100,
            textAlign: 'left',
            borderRadius: 40,
            background: color.butter,
            padding: '40px 52px',
            display: 'flex',
            alignItems: 'center',
            gap: 32,
          }}
        >
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 96,
              height: 96,
              borderRadius: 28,
              background: 'rgba(255,255,255,0.7)',
            }}
          >
            <Icon name="batteryCharging01" size={52} tint={color.amber} />
          </span>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-0.03em' }}>
              {unplug < 0.5 ? 'Charging' : 'On battery'}
            </span>
            <span style={{ fontFamily: font.mono, fontSize: 30, color: color.body }}>
              {level.toFixed(0)}% left
            </span>
          </span>
          <Status running label="Still running" />
        </div>
      </Rise>
    </>
  )
}

export function Alive() {
  const frame = useCurrentFrame()
  const firstOut = interpolate(frame, [POWER_AT - 10, POWER_AT], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const block = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  } as const
  return (
    <Scene>
      {frame < POWER_AT && (
        <div style={{ ...block, opacity: firstOut }}>
          <Restart />
        </div>
      )}
      {frame >= POWER_AT && (
        <div style={block}>
          <Battery />
        </div>
      )}
    </Scene>
  )
}
