import { PlaceholderScreen } from './PlaceholderScreen'

export function AlertsScreen() {
  return (
    <PlaceholderScreen
      intro="Choose how alerts reach you — audio, haptic or combined — then preview and fine-tune them."
      planned={[
        'Audio / haptic / combined selector',
        'Alert intensity and volume controls',
        'Preview button with sound and a simulated haptic animation',
      ]}
    />
  )
}
