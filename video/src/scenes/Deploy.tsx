import { interpolate, useCurrentFrame } from 'remotion'
import { Dot, Headline, Icon, Rise, Scene, useEnter } from '../parts.tsx'
import { color, font } from '../theme.ts'

// "Run dukoi deploy, and you've got a live URL. In under two minutes."
export const TYPE_AT = 4
export const LIVE_AT = 72
const COMMAND = 'dukoi deploy'
const HEADLINE_AT = 118

const lines = [
  { text: 'Packing hono-api', at: 40 },
  { text: 'Starting on your phone', at: 52 },
]

export function Deploy() {
  const frame = useCurrentFrame()
  const typed = COMMAND.slice(0, Math.max(0, Math.floor((frame - TYPE_AT) / 2.2)))
  const caret = Math.floor(frame / 15) % 2 === 0
  const live = useEnter(LIVE_AT, 18)
  const away = interpolate(frame, [HEADLINE_AT - 10, HEADLINE_AT + 4], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const timer = Math.min(
    108,
    Math.round(
      interpolate(frame, [HEADLINE_AT, HEADLINE_AT + 30], [0, 108], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }),
    ),
  )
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
          gap: 48,
          opacity: away,
          transform: `translateY(${(1 - away) * -40}px)`,
        }}
      >
        <div
          style={{
            width: 1160,
            borderRadius: 40,
            background: color.night,
            padding: '44px 56px',
            fontFamily: font.mono,
            fontSize: 40,
            lineHeight: 1.7,
            color: color.logText,
          }}
        >
          <div>
            <span style={{ color: color.nightMuted }}>$ </span>
            {typed}
            {frame < 40 && (
              <span
                style={{
                  display: 'inline-block',
                  width: 20,
                  height: 44,
                  marginLeft: 6,
                  verticalAlign: 'middle',
                  background: caret ? color.logNote : 'transparent',
                }}
              />
            )}
          </div>
          {lines.map((l) => (
            <div key={l.text} style={{ color: color.nightMuted, opacity: frame >= l.at ? 1 : 0 }}>
              {l.text}
            </div>
          ))}
          <div style={{ color: '#3ddc84', opacity: frame >= LIVE_AT - 6 ? 1 : 0 }}>
            Live at https://hono-api.example.com
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 22,
            padding: '30px 48px',
            borderRadius: 999,
            background: color.canvas,
            opacity: live,
            transform: `scale(${0.9 + live * 0.1})`,
            boxShadow: '0 30px 60px -30px rgba(22,22,26,0.25)',
          }}
        >
          <Dot tint={color.running} size={22} glow />
          <span style={{ fontFamily: font.mono, fontSize: 48, fontWeight: 500 }}>
            hono-api.example.com
          </span>
          <Icon name="globe02" size={44} tint={color.running} />
        </div>
      </div>
      {frame >= HEADLINE_AT - 4 && (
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
          <Rise at={HEADLINE_AT}>
            <Headline size={136}>Live in under two minutes</Headline>
          </Rise>
          <Rise at={HEADLINE_AT + 10}>
            <div
              style={{
                marginTop: 48,
                padding: '20px 44px',
                borderRadius: 999,
                background: color.mint,
                color: '#0f7a3f',
                fontFamily: font.mono,
                fontSize: 52,
                fontWeight: 500,
              }}
            >
              {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, '0')}
            </div>
          </Rise>
        </div>
      )}
    </Scene>
  )
}
