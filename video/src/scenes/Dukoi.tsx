import { Headline, Rise, Scene, useEnter } from '../parts.tsx'
import { color } from '../theme.ts'

// "Dukoi turns it into a real app server. No root. No Termux."
function Pill({ children, at }: { children: string; at: number }) {
  const p = useEnter(at, 14)
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '22px 40px',
        borderRadius: 999,
        background: color.card,
        fontSize: 44,
        fontWeight: 700,
        opacity: p,
        transform: `scale(${0.85 + p * 0.15})`,
      }}
    >
      {children}
    </span>
  )
}

export function Dukoi() {
  return (
    <Scene background={color.lavender}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <Rise at={0}>
          <Headline size={220} style={{ color: color.violet, letterSpacing: '-0.05em' }}>
            Dukoi
          </Headline>
        </Rise>
        <Rise at={14}>
          <Headline size={72} style={{ marginTop: 12, fontWeight: 700 }}>
            turns it into a real app server
          </Headline>
        </Rise>
        <div style={{ display: 'flex', gap: 24, marginTop: 64 }}>
          <Pill at={88}>No root</Pill>
          <Pill at={106}>No Termux</Pill>
        </div>
      </div>
    </Scene>
  )
}
