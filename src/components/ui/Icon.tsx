const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function PlayIcon() {
  return (
    <svg {...base} aria-hidden>
      <path d="m7 4 13 8L7 20V4z" />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg {...base} aria-hidden>
      <path d="m5 13 4 4L19 7" />
    </svg>
  )
}

export function SpeakerIcon() {
  return (
    <svg {...base} aria-hidden>
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    </svg>
  )
}

export function WaveIcon() {
  return (
    <svg {...base} aria-hidden>
      <path d="M2 12h3l2-6 3 12 3-9 2 3h7" />
    </svg>
  )
}
