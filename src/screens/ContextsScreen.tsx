import { PlaceholderScreen } from './PlaceholderScreen'

export function ContextsScreen() {
  return (
    <PlaceholderScreen
      intro="Walking, Transit and Stationary modes each carry their own notification preferences. Context switching is simulated."
      planned={[
        'Mode selector for Walking, Transit and Stationary',
        'Per-mode notification on/off',
        'Minimum alert priority per mode',
      ]}
    />
  )
}
