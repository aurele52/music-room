import { useRef, useState } from 'react'
import type { MusicPlaylist } from '../../../../shared/music/musicPlaylists'
import { canEditPlaylistItems } from '../../../../shared/music/musicPlaylistActions'
import type { PlaylistState } from '../hooks/usePlaylists'
import { theme } from '../../../../ui/theme'
import PlaylistTrack from './PlaylistTrack'

type Drag = { playlistId: string; itemId: string; revision: number }

export default function PlaylistTrackList({ state, playlist }: {
  state: PlaylistState
  playlist: MusicPlaylist
}) {
  const drag = useRef<Drag | null>(null)
  const [target, setTarget] = useState<string | null>(null)
  const enabled = Boolean(state.listing && state.view?.source === 'server' &&
    canEditPlaylistItems(state.listing, playlist.id) && !state.busy && !state.loading &&
    playlist.items.length > 1)

  function clearDrag() {
    drag.current = null
    setTarget(null)
  }

  function canDrop(itemId: string) {
    const source = drag.current
    return enabled && source !== null && source.playlistId === playlist.id &&
      source.itemId !== itemId
  }

  return (
    <div>
      {enabled && <div style={{ color: theme.muted, fontSize: 13, marginBottom: 8 }}>
        Glisse la poignée d&apos;un morceau pour le déplacer.
      </div>}
      {playlist.items.map((item, index) => (
        <div key={item.id}
          style={{ display: 'flex', alignItems: 'flex-start', gap: 8,
            outline: enabled && target === item.id ? `2px solid ${theme.primary}` : 'none',
            borderRadius: 6 }}
          onDragOver={event => {
            if (!canDrop(item.id)) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            setTarget(item.id)
          }}
          onDragLeave={event => {
            if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
            setTarget(current => current === item.id ? null : current)
          }}
          onDrop={event => {
            if (!canDrop(item.id)) return
            event.preventDefault()
            const source = drag.current
            clearDrag()
            if (source) state.dropItem(playlist.id, source.itemId, item.id, source.revision)
          }}>
          {enabled && <span draggable
            aria-label={`Déplacer ${item.title}`}
            title="Glisser pour déplacer"
            style={{ cursor: 'grab', color: theme.primary, padding: '12px 4px', userSelect: 'none' }}
            onDragStart={event => {
              if (!enabled) { event.preventDefault(); return }
              event.dataTransfer.effectAllowed = 'move'
              event.dataTransfer.setData('text/plain', item.id)
              drag.current = { playlistId: playlist.id, itemId: item.id, revision: playlist.revision }
            }}
            onDragEnd={clearDrag}>⠿</span>}
          <div style={{ flex: 1, minWidth: 0 }}>
            <PlaylistTrack state={state} playlist={playlist} item={item} index={index} />
          </div>
        </div>
      ))}
    </div>
  )
}
