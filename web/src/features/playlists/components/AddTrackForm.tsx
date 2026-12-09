import { MAX_PLAYLIST_ITEMS } from '@music-room/shared'
import CatalogSelector from '../../voting/components/CatalogSelector'
import type { PlaylistsState } from '../hooks/usePlaylists'

type Props = {
  state: PlaylistsState
  eventId: string
}

export default function AddTrackForm({
  state, eventId
}: Props) {
  const {
    data, canWork, addTrack, canEditItems,
    selectedPlaylist, selectedPlaylistId,
    setSelectedPlaylistId,
    choices, selectedTrackId, setSelectedTrackId
  } = state

  return (
    <>
      {data.canEdit && data.playlists.length > 0 && (
        <form
          className="playlist-form"
          onSubmit={(event) => {
            void addTrack(event)
          }}
        >
          <h4>Ajouter un morceau</h4>

          <label htmlFor={`playlist-select-${eventId}`}>
            Playlist
          </label>

          <select
            id={`playlist-select-${eventId}`}
            value={selectedPlaylistId}
            required
            disabled={!canWork}
            onChange={(event) =>
              setSelectedPlaylistId(event.target.value)
            }
          >
            <option value="">Choisir une playlist</option>

            {data.playlists.map((playlist) => (
              <option
                key={playlist.id}
                value={playlist.id}
                disabled={
                  !canEditItems(playlist) ||
                  playlist.items.length >= MAX_PLAYLIST_ITEMS
                }
              >
                {playlist.title}
              </option>
            ))}
          </select>

          <CatalogSelector
            id={`playlist-track-${eventId}`}
            tracks={choices.tracks.filter(track =>
              !selectedPlaylist?.items.some(item =>
                item.title === track.title &&
                item.artist === track.artist
              )
            )}
            selectedId={selectedTrackId}
            onSelect={setSelectedTrackId}
            disabled={!canWork}
            premium={choices.premium}
            searching={choices.searching}
            search={choices.search}
            error={choices.error}
          />

          <button
            type="submit"
            disabled={
              !canWork ||
              !selectedTrackId ||
              !selectedPlaylist ||
              !canEditItems(selectedPlaylist) ||
              selectedPlaylist.items.length >= MAX_PLAYLIST_ITEMS
            }
          >
            Ajouter le morceau
          </button>
        </form>
      )}
    </>
  )
}
