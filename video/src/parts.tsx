import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { type IconName, icons } from './icons.ts'
import { color, font } from './theme.ts'

/** 0 to 1, starting at `at` frames into the scene. Smooth, with no bounce. */
export function useEnter(at = 0, durationInFrames = 18) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  return spring({ frame: frame - at, fps, durationInFrames, config: { damping: 200 } })
}

/** Rises in from below and fades in. */
export function Rise({
  at = 0,
  distance = 40,
  children,
  style,
}: {
  at?: number
  distance?: number
  children: ReactNode
  style?: CSSProperties
}) {
  const p = useEnter(at)
  return (
    <div style={{ opacity: p, transform: `translateY(${(1 - p) * distance}px)`, ...style }}>
      {children}
    </div>
  )
}

/** Every scene fades in and out at its edges so cuts feel soft. */
export function Scene({
  children,
  background = color.card,
}: {
  children: ReactNode
  background?: string
}) {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const out = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const inn = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill
      style={{
        background,
        opacity: Math.min(out, inn),
        fontFamily: font.display,
        color: color.ink,
      }}
    >
      {children}
    </AbsoluteFill>
  )
}

export function Headline({
  children,
  size = 112,
  style,
}: {
  children: ReactNode
  size?: number
  style?: CSSProperties
}) {
  return (
    <h1
      style={{
        margin: 0,
        fontSize: size,
        lineHeight: 1.04,
        fontWeight: 800,
        letterSpacing: '-0.035em',
        textWrap: 'balance',
        ...style,
      }}
    >
      {children}
    </h1>
  )
}

export function Icon({
  name,
  size = 48,
  tint = 'currentColor',
  style,
}: {
  name: IconName
  size?: number
  tint?: string
  style?: CSSProperties
}) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        color: tint,
        flexShrink: 0,
        ...style,
      }}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: our own icon files, copied into the repo
      dangerouslySetInnerHTML={{ __html: icons[name] }}
    />
  )
}

/** A plain phone: dark body, rounded screen, a small camera dot. */
export function Phone({
  width = 400,
  children,
  screen = color.card,
  style,
}: {
  width?: number
  children?: ReactNode
  screen?: string
  style?: CSSProperties
}) {
  const height = width * 2.05
  const bezel = width * 0.04
  return (
    <div
      style={{
        width,
        height,
        borderRadius: width * 0.15,
        background: color.night,
        padding: bezel,
        boxShadow: '0 40px 80px -30px rgba(22,22,26,0.45)',
        ...style,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: width * 0.115,
          background: screen,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: width * 0.04,
            left: '50%',
            width: width * 0.05,
            height: width * 0.05,
            marginLeft: -width * 0.025,
            borderRadius: '50%',
            background: color.night,
          }}
        />
        {children}
      </div>
    </div>
  )
}

export function Dot({
  tint,
  size = 16,
  glow = false,
}: {
  tint: string
  size?: number
  glow?: boolean
}) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '50%',
        background: tint,
        boxShadow: glow ? `0 0 0 ${size * 0.5}px ${tint}33` : undefined,
        flexShrink: 0,
      }}
    />
  )
}
