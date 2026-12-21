import { interpolate, useCurrentFrame } from 'remotion'
import { Rise, Scene, useEnter } from '../parts.tsx'
import { color } from '../theme.ts'

// "A five-dollar server gives you one core and one gig of memory.
//  Your phone has eight cores, six gigs, and it costs nothing."
const PHONE_AT = 108

function Row({
  label,
  value,
  at,
  strong,
}: {
  label: string
  value: string
  at: number
  strong?: boolean
}) {
  return (
    <Rise at={at} distance={20}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          padding: '26px 0',
          borderTop: `2px solid ${strong ? 'rgba(24,169,87,0.18)' : color.divider}`,
        }}
      >
        <span style={{ fontSize: 34, fontWeight: 600, color: color.body }}>{label}</span>
        <span
          style={{
            fontSize: 60,
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: strong ? '#0f7a3f' : color.ink,
          }}
        >
          {value}
        </span>
      </div>
    </Rise>
  )
}

function Card({
  title,
  at,
  tint,
  children,
}: {
  title: string
  at: number
  tint: string
  children: React.ReactNode
}) {
  const p = useEnter(at, 20)
  return (
    <div
      style={{
        width: 680,
        padding: '56px 60px 40px',
        borderRadius: 48,
        background: tint,
        opacity: p,
        transform: `translateY(${(1 - p) * 50}px) scale(${0.96 + p * 0.04})`,
      }}
    >
      <div style={{ fontSize: 52, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 28 }}>
        {title}
      </div>
      {children}
    </div>
  )
}

export function Compare() {
  const frame = useCurrentFrame()
  const count = (to: number, at: number) =>
    Math.round(
      interpolate(frame, [at, at + 24], [1, to], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    )
  const price = Math.round(
    interpolate(frame, [PHONE_AT + 70, PHONE_AT + 90], [5, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )
  // The server card steps back once the phone card arrives.
  const dim = interpolate(frame, [PHONE_AT, PHONE_AT + 20], [1, 0.55], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  return (
    <Scene>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 64,
        }}
      >
        <div style={{ opacity: dim }}>
          <Card title="A $5 server" at={0} tint={color.canvas}>
            <Row label="Cores" value="1" at={20} />
            <Row label="Memory" value="1 GB" at={40} />
            <Row label="Each month" value="$5" at={60} />
          </Card>
        </div>
        <Card title="Your old phone" at={PHONE_AT} tint={color.mint}>
          <Row label="Cores" value={String(count(8, PHONE_AT + 22))} at={PHONE_AT + 18} strong />
          <Row label="Memory" value={`${count(6, PHONE_AT + 46)} GB`} at={PHONE_AT + 42} strong />
          <Row label="Each month" value={`$${price}`} at={PHONE_AT + 66} strong />
        </Card>
      </div>
    </Scene>
  )
}
