import { Card } from '../components/ui'
import { ScreenIntro } from './ScreenIntro'

/** Reusable "coming next" placeholder for screens not yet built. */
export function PlaceholderScreen({
  intro,
  planned,
}: {
  intro: string
  planned: string[]
}) {
  return (
    <div className="space-y-4">
      <ScreenIntro>{intro}</ScreenIntro>
      <Card>
        <h2 className="text-sm font-semibold text-ink-900">Planned for this screen</h2>
        <ul className="mt-3 space-y-2">
          {planned.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-ink-600">
              <span
                aria-hidden
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-pill bg-brand-400"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
