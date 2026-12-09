import { Text, View } from 'react-native'
import { theme } from './theme'

interface Props {
  label: string
  value: string
  onChangeText: (value: string) => void
  kind: 'start' | 'end'
  disabled?: boolean
}

export function DateTimeField({ label, value, onChangeText, disabled = false }: Props) {
  return (
    <View style={{ gap: 9, paddingVertical: 6 }}>
      <Text style={{ color: theme.text, fontWeight: '700' }}>{label}</Text>
      <input type="datetime-local" aria-label={label}
        value={value.replace(' ', 'T')} disabled={disabled}
        onChange={event => onChangeText(event.currentTarget.value.replace('T', ' '))}
        style={{
          width: '100%', boxSizing: 'border-box',
          padding: 12, borderRadius: 8,
          color: theme.text, background: theme.surface,
          border: `1px solid ${theme.border}`, colorScheme: 'dark'
        }} />
    </View>
  )
}
