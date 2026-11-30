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

export function ChevronIcon({ open = false }: { open?: boolean }) {
  return (
    <svg
      {...base}
      aria-hidden
      className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/** Bicycle / cyclist. */
export function BicycleIcon() {
  return (
    <svg {...base} aria-hidden>
      <circle cx="5.5" cy="17.5" r="3.5" />
      <circle cx="18.5" cy="17.5" r="3.5" />
      <path d="M15 17.5 9 7h4m-6 10.5L12 9l3 3h3" />
    </svg>
  )
}

/** Road traffic / vehicle. */
export function CarIcon() {
  return (
    <svg {...base} aria-hidden>
      <path d="M5 13 6.5 8.5A2 2 0 0 1 8.4 7h7.2a2 2 0 0 1 1.9 1.5L19 13" />
      <path d="M4 13h16v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H7v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4z" />
      <path d="M7 16h.01M17 16h.01" />
    </svg>
  )
}

/** Emergency / siren. */
export function SirenIcon() {
  return (
    <svg {...base} aria-hidden>
      <path d="M6 15a6 6 0 0 1 12 0v2H6v-2z" />
      <path d="M4 20h16M12 3v2M5 7 6.5 8.5M19 7l-1.5 1.5" />
    </svg>
  )
}

/** Transit / train carriage. */
export function TrainIcon() {
  return (
    <svg {...base} aria-hidden>
      <rect x="5" y="4" width="14" height="13" rx="3" />
      <path d="M5 11h14M9 17l-2 3m8-3 2 3" />
      <path d="M9.5 14h.01M14.5 14h.01" />
    </svg>
  )
}
