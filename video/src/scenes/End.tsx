import { Headline, Rise, Scene } from '../parts.tsx'
import { color, font } from '../theme.ts'

// "Turn your old phone into a server. Dukoi."
export function End() {
  return (
    <Scene>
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
          <Headline size={136} style={{ maxWidth: 1400 }}>
            Turn your old phone into a server
          </Headline>
        </Rise>
        <Rise at={50}>
          <div
            style={{
              marginTop: 72,
              padding: '30px 52px',
              borderRadius: 32,
              background: color.night,
              color: color.logText,
              fontFamily: font.mono,
              fontSize: 40,
            }}
          >
            <span style={{ color: color.nightMuted }}>$ </span>curl -fsSL https://dukoi.com/install
            | sh
          </div>
        </Rise>
        <Rise at={86}>
          <div
            style={{
              marginTop: 64,
              fontSize: 64,
              fontWeight: 800,
              letterSpacing: '-0.04em',
              color: color.violet,
            }}
          >
            dukoi.com
          </div>
        </Rise>
      </div>
    </Scene>
  )
}
