import type { MusicPlaylist } from '../../../../shared/music/musicPlaylists'
import type { PlaylistState } from '../hooks/usePlaylists'
import PlaylistTrack from './PlaylistTrack'

export interface PlaylistTrackListProps {
  state: PlaylistState
  playlist: MusicPlaylist
}

export default function PlaylistTrackList({ state, playlist }: PlaylistTrackListProps) {
  return <>{playlist.items.map((item, index) => (
    <PlaylistTrack key={item.id} state={state} playlist={playlist} item={item} index={index} />
  ))}</>
}
