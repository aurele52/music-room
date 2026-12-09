import { useState } from 'react'
import { Text, View } from 'react-native'
import { Action } from '../../../../ui/Controls'
import type { MusicPlaylist } from '../../../../shared/music/musicPlaylists'
import type { PlaylistState } from '../hooks/usePlaylists'
import { styles } from './playlistStyles'
import { canEditPlaylistItems } from '../../../../shared/music/musicPlaylistActions'
import { useSession } from '../../../../session/SessionProvider'
import { useCatalogChoices } from '../../hooks/useCatalogChoices'
import CatalogSelector from '../../components/CatalogSelector'

interface Props {
  state: PlaylistState
  playlist: MusicPlaylist
}

export default function AddTrackForm({ state, playlist }: Props) {
  const { listing, addItem, busy, loading } = state
  const { session } = useSession()
  const token = session.status === 'authenticated'
    ? session.token : ''

  const choices = useCatalogChoices(token)
  const [selectedId, setSelectedId] = useState('')

  const available = choices.tracks.filter(track =>
    !playlist.items.some(item =>
      item.title === track.title &&
      item.artist === track.artist
    )
  )

  const selected = available.find(track => track.id === selectedId)

  if (!listing || !canEditPlaylistItems(listing, playlist.id)) {
    return null
  }

  return (
    <View style={styles.addForm}>
      <Text style={styles.subheading}>Ajouter un morceau</Text>

      <CatalogSelector
        tracks={available}
        selectedId={selectedId}
        onSelect={setSelectedId}
        disabled={busy || loading}
        premium={choices.premium}
        searching={choices.searching}
        search={choices.search}
        error={choices.error}
      />

      <Action
        label="Ajouter à cette playlist"
        disabled={busy || loading || !selected}
        onPress={() => {
          if (!selected) return

          addItem(playlist.id, {
            title: selected.title,
            artist: selected.artist,
            catalogTrackId: selected.id
          })

          setSelectedId('')
        }}
      />
    </View>
  )
}
