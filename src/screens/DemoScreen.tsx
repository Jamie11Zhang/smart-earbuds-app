import { PlaceholderScreen } from './PlaceholderScreen'

export function DemoScreen() {
  return (
    <PlaceholderScreen
      intro="Trigger a simulated event, such as an approaching cyclist, and experience how your current alert settings shape the result. All events are manually triggered — nothing is detected in the real world."
      planned={[
        'Catalogue of simulated environmental events',
        'Trigger an event and see the resulting alert',
        'Alert outcome reflects your configured channel, intensity and active context',
      ]}
    />
  )
}
