import { useEffect, useState } from 'react'
import { libraryChoices } from '../../../lib/catalogLibrary'
import { loadCatalogLibrary } from '../../../lib/offline/database'
import type { CatalogTrack } from '../../../lib/musicCatalog'
import { Action } from '../../../ui/Controls'
import type { MusicPlaylist } from '../../../lib/musicPlaylists'
import type { OfflinePlaylistState } from '../hooks/useOfflinePlaylists'
import { localCatalog } from '../../../lib/musicCatalog'
import CatalogSelector from '../../voting/components/CatalogSelector'

interface Props {
  state: OfflinePlaylistState
  playlist: MusicPlaylist
  editable: boolean
}

export default function OfflineAddTrackForm({
  state, playlist, editable
}: Props) {
  const {
    adding, setAdding, title, setTitle, artist,
    setArtist, edit, openAdd, busy
  } = state

  const [saved, setSaved] = useState<CatalogTrack[]>([])

  useEffect(() => {
    let active = true
    setSaved([])

    if (adding === playlist.id) {
      void loadCatalogLibrary(state.userId)
        .then(library => {
          if (active) setSaved(libraryChoices(library))
        })
        .catch(() => {})
    }

    return () => { active = false }
  }, [state.userId, adding, playlist.id])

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
      {editable && adding !== playlist.id ? (
        <Action
          label="Ajouter un morceau"
          secondary
          onPress={() => openAdd(playlist.id)}
        />
      ) : null}

      {editable && adding === playlist.id ? (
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
      ) : null}
    </>
  )
}
