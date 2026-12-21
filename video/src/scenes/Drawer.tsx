import { interpolate, useCurrentFrame } from 'remotion'
import { Headline, Phone, Rise, Scene, useEnter } from '../parts.tsx'
import { color } from '../theme.ts'

// "That old phone in your drawer? It's faster than the server you rent."
export function Drawer() {
  const frame = useCurrentFrame()
  const lift = useEnter(10, 40)
  const float = Math.sin(frame / 18) * 6
  const drawerOpen = useEnter(0, 24)
  return (
    <Scene>
      <div style={{ position: 'absolute', left: 160, top: 360, width: 860 }}>
        <Rise at={4}>
          <Headline>That old phone in your drawer</Headline>
        </Rise>
        <Rise at={66}>
          <Headline size={64} style={{ marginTop: 36, color: color.violet, fontWeight: 700 }}>
            is faster than the server you rent
          </Headline>
        </Rise>
      </div>
      <div style={{ position: 'absolute', left: 1140, top: 0, width: 620, height: 1080 }}>
        <div
          style={{
            position: 'absolute',
            left: 155,
            top: interpolate(lift, [0, 1], [620, 210]) + float,
            transform: `rotate(${interpolate(lift, [0, 1], [-8, 4])}deg)`,
          }}
        >
          <Phone width={310}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                background: color.nightRaised,
              }}
            >
              <div
                style={{
                  width: 70,
                  height: 6,
                  borderRadius: 3,
                  background: color.nightHigh,
                  marginTop: 420,
                }}
              />
            </div>
          </Phone>
        </div>
        {/* The drawer front sits on top of the phone, so the phone rises out of it. */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 700 - drawerOpen * 20,
            width: 620,
            height: 260,
            borderRadius: 40,
            background: color.lavender,
            display: 'grid',
            placeItems: 'center',
            boxShadow: '0 30px 60px -30px rgba(123,63,242,0.35)',
          }}
        >
          <div style={{ width: 180, height: 26, borderRadius: 13, background: '#d9ccf7' }} />
        </div>
      </div>
    </Scene>
  )
}
