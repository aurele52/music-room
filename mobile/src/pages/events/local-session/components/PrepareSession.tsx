import { useState } from 'react'
import { Text, View } from 'react-native'
import { Action, Notice } from '../../../../ui/Controls'
import { usePlaylists } from '../../playlists/hooks/usePlaylists'
import type { LiveSessionState } from '../hooks/useLiveSession'
import { styles } from './playerStyles'

function PlaylistSelection({ state }: { state: LiveSessionState }) {
  const { listing, loading, busy, error, view } = usePlaylists()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const playlists = view?.source === 'server' ? listing?.playlists ?? [] : []
  const selected = playlists.find(playlist => playlist.id === selectedId)
  const disabled = !state.canControl || busy || loading

  return (
    <>
      {error ? <Notice error>{error}</Notice> : null}
      <Action secondary
        label={`${selected?.title ?? (loading ? 'Chargement…' : 'Sélectionner une playlist')} ▾`}
        disabled={disabled || playlists.length === 0}
        onPress={() => setOpen(value => !value)} />
      {open && !disabled ? playlists.map(playlist => (
        <Action key={playlist.id} secondary label={playlist.title}
          onPress={() => { setSelectedId(playlist.id); setOpen(false) }} />
      )) : null}
      <Action label="Lancer depuis la playlist"
        disabled={disabled || !listing?.organizer || listing.finished || !selected || selected.items.length === 0}
        onPress={() => { if (selected) state.start(selected.id) }} />
    </>
  )
}

export default function PrepareSession({ state }: { state: LiveSessionState }) {
  if (!state.data?.canControl) return null

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Préparer une session</Text>
      <Action label="Lancer depuis le classement"
        disabled={!state.canControl} onPress={() => state.start()} />
      <PlaylistSelection state={state} />
    </View>
  )
}
