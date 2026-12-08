import { useState } from 'react'
import { View } from 'react-native'
import { Action, Notice } from '../../../ui/Controls'
import {
  usePlaylists
} from '../../playlists/hooks/usePlaylists'
import PlaylistCard from '../../playlists/components/PlaylistCard'
import CreatePlaylistForm from '../../playlists/components/CreatePlaylistForm'
import { canCreatePlaylist } from '../../../lib/musicPlaylists'

export default function SessionPlaylistEditor({
  canPrepare
}: {
  canPrepare: boolean
}) {
  const state = usePlaylists()
  const {
    listing, loading, busy,
    error, message, view
  } = state

  const [creating, setCreating] = useState(false)
  const [selectedId, setSelectedId] =
    useState<string | null>(null)

  const selected = listing?.playlists.find(
    playlist => playlist.id === selectedId
  )

  return (
    <View style={{ gap: 12 }}>
      {error ? <Notice error>{error}</Notice> : null}
      {message ? <Notice>{message}</Notice> : null}

      {loading ? (
        <Notice>Actualisation des playlists…</Notice>
      ) : null}

      {listing && view?.source === 'server' ? (
        <>
          {canCreatePlaylist(listing) ? (
            <Action
              secondary
              label={creating
                ? 'Fermer le formulaire'
                : 'Créer une playlist'}
              onPress={() => setCreating(value => !value)}
              disabled={busy || loading}
            />
          ) : null}

          {creating && canCreatePlaylist(listing) ? (
            <CreatePlaylistForm state={state} />
          ) : null}

          {listing.playlists.map(playlist => (
            <Action
              key={playlist.id}
              secondary
              label={playlist.title}
              onPress={() => setSelectedId(playlist.id)}
            />
          ))}

          {selected ? (
            <>
              {canPrepare && listing.organizer ? (
                <Action
                  label="Préparer la lecture de cette playlist"
                  disabled={
                    busy ||
                    loading ||
                    listing.finished ||
                    selected.items.length === 0
                  }
                  onPress={() => state.preparePlaylist(
                    selected.id
                  )}
                />
              ) : null}

              <PlaylistCard
                key={selected.id}
                state={state}
                playlist={selected}
              />
            </>
          ) : null}
        </>
      ) : null}
    </View>
  )
}
