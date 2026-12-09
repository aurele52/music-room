import { Pressable, StyleSheet, Text, View } from 'react-native'
import { theme } from '../../../../ui/theme'
import type { LiveSessionState } from '../hooks/useLiveSession'

function IconButton({ icon, label, disabled, onPress }: {
  icon: string
  label: string
  disabled: boolean
  onPress?: () => void
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={[styles.button, disabled && { opacity: 0.35 }]}>
      <Text style={styles.icon}>{icon}</Text>
    </Pressable>
  )
}

export default function SessionControls({ state, retry }: {
  state: LiveSessionState
  retry?: () => void
}) {
  const { live, canOperate, control } = state
  if (!live) return null
  const playing = live.state === 'PLAYING' && !retry

  return (
    <View style={styles.row}>
      <IconButton
        icon="⏮︎"
        label="Précédent"
        disabled={!canOperate || live.currentIndex <= 0}
        onPress={() => { control('previous') }}
      />
      <IconButton icon={playing ? '⏸︎' : '▶︎'}
        label={playing ? 'Pause' : 'Lecture'} disabled={!canOperate}
        onPress={() => { if (retry) retry(); else control(playing ? 'pause' : 'play') }} />
      <IconButton icon="⏭︎" label="Suivant" disabled={!canOperate}
        onPress={() => { control('next') }} />
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
  button: { minWidth: 56, minHeight: 52, borderRadius: 12, borderWidth: 1,
    borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 26, color: theme.primary }
})
