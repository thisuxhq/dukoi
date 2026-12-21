import { interpolate, useCurrentFrame } from 'remotion'
import { Icon, Phone, Scene, useEnter } from '../parts.tsx'
import { color } from '../theme.ts'

// "Install the app. Pair your computer, and tap Approve."
export const TAP_AT = 100

const steps = [
  { label: 'Install the app', at: 0 },
  { label: 'Pair your computer', at: 42 },
  { label: 'Tap Approve', at: 88 },
]

function Step({ n, label, at }: { n: number; label: string; at: number }) {
  const frame = useCurrentFrame()
  const p = useEnter(at, 16)
  const next = steps[n]
  const active = frame >= at && (!next || frame < next.at)
  const fade = interpolate(frame, [at, at + 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 36,
        opacity: p * (active ? 1 : 0.35),
        transform: `translateX(${(1 - p) * -30}px)`,
      }}
    >
      <span
        style={{
          display: 'grid',
          placeItems: 'center',
          width: 96,
          height: 96,
          borderRadius: 32,
          background: active ? color.violet : color.canvas,
          color: active ? '#fff' : color.violet,
          fontSize: 48,
          fontWeight: 800,
          opacity: 0.6 + fade * 0.4,
        }}
      >
        {n}
      </span>
      <span style={{ fontSize: 84, fontWeight: 800, letterSpacing: '-0.035em' }}>{label}</span>
    </div>
  )
}

export function Pair() {
  const frame = useCurrentFrame()
  const phoneIn = useEnter(6, 24)
  const press = interpolate(frame, [TAP_AT - 4, TAP_AT, TAP_AT + 6], [1, 0.94, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const ripple = interpolate(frame, [TAP_AT, TAP_AT + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const paired = useEnter(TAP_AT + 8, 16)
  return (
    <Scene>
      <div
        style={{
          position: 'absolute',
          left: 160,
          top: 0,
          height: 1080,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 56,
        }}
      >
        {steps.map((s, i) => (
          <Step key={s.label} n={i + 1} label={s.label} at={s.at} />
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 1240,
          top: 120,
          opacity: phoneIn,
          transform: `translateY(${(1 - phoneIn) * 80}px)`,
        }}
      >
        <Phone width={410}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              padding: '120px 36px 48px',
              display: 'flex',
              flexDirection: 'column',
              fontFamily: 'inherit',
            }}
          >
            <div
              style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}
            >
              Pair with this computer?
            </div>
            <div style={{ marginTop: 16, fontSize: 26, fontWeight: 600, color: color.muted }}>
              MacBook Pro on your Wi-Fi
            </div>
            <div style={{ flex: 1 }} />
            <div style={{ position: 'relative', height: 100 }}>
              {/* Approve button, then the paired state on top */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 30,
                  background: color.violet,
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 36,
                  fontWeight: 800,
                  transform: `scale(${press})`,
                  overflow: 'hidden',
                }}
              >
                Approve
                <span
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    width: 400,
                    height: 400,
                    marginLeft: -200,
                    marginTop: -200,
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.35)',
                    transform: `scale(${ripple})`,
                    opacity: 1 - ripple,
                  }}
                />
              </div>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 30,
                  background: color.running,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  fontSize: 36,
                  fontWeight: 800,
                  opacity: paired,
                }}
              >
                <Icon name="tick02" size={44} />
                Paired
              </div>
            </div>
          </div>
        </Phone>
      </div>
    </Scene>
  )
}
