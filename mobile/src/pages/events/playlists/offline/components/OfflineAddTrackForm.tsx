import { useEffect, useState } from 'react'
import { libraryChoices } from '../../../../../shared/catalog/catalogLibrary'
import { loadCatalogLibrary } from '../../../../../offline/database'
import type { CatalogTrack } from '../../../../../shared/catalog/musicCatalog'
import { Action } from '../../../../../ui/Controls'
import type { MusicPlaylist } from '../../../../../shared/music/musicPlaylists'
import type { OfflinePlaylistState } from '../hooks/useOfflinePlaylists'
import { localCatalog } from '../../../../../shared/catalog/musicCatalog'
import CatalogSelector from '../../../components/CatalogSelector'

interface Props {
  state: OfflinePlaylistState
  playlist: MusicPlaylist
  editable: boolean
}

export default function OfflineAddTrackForm({
  state, playlist, editable
}: Props) {
  if (!editable) return null

  if (state.adding !== playlist.id) {
    return (
      <Action
        label="Ajouter un morceau"
        secondary
        onPress={() => state.openAdd(playlist.id)}
      />
    )
  }

  return (
    <AddTrackFields
      key={JSON.stringify([state.userId, playlist.id])}
      state={state}
      playlist={playlist}
    />
  )
}

function AddTrackFields({
  state, playlist
}: Omit<Props, 'editable'>) {
  const {
    setAdding, title, setTitle, artist,
    setArtist, edit, busy
  } = state

  const [saved, setSaved] = useState<CatalogTrack[]>([])

  useEffect(() => {
    let active = true
    void loadCatalogLibrary(state.userId)
      .then(library => {
        if (active) setSaved(libraryChoices(library))
      })
      .catch(() => {})

    return () => { active = false }
  }, [state.userId])

  const tracks = [...localCatalog, ...saved].filter(track =>
    !playlist.items.some(item =>
      item.title === track.title &&
      item.artist === track.artist
    )
  )

  const selected = tracks.find(track =>
    track.title === title && track.artist === artist
  )

  return (
    <>
          <CatalogSelector
            tracks={tracks}
            selectedId={selected?.id ?? ''}
            disabled={busy}
            onSelect={id => {
              const track = tracks.find(item => item.id === id)
              setTitle(track?.title ?? '')
              setArtist(track?.artist ?? '')
            }}
          />

          <Action
            label="Enregistrer hors ligne"
            disabled={busy || !selected}
            onPress={() => {
              if (!selected) return

              void edit(playlist.id, {
                type: 'add',
                draft: {
                  title: selected.title,
                  artist: selected.artist,
                  catalogTrackId: selected.id
                }
              })
            }}
          />

          <Action
            label="Annuler"
            secondary
            onPress={() => setAdding(null)}
          />
    </>
  )
}
