import {
  useOfflinePlaylists,
  type OfflinePlaylistProps
} from './hooks/useOfflinePlaylists'
import OfflinePlaylistContent from './components/OfflinePlaylistContent'
import { useAndroidBack } from '../../../../ui/useAndroidBack'

export function OfflinePlaylistEditor(
  props: OfflinePlaylistProps & {
    onClose?: () => void
  }
) {
  const state = useOfflinePlaylists(props)

  useAndroidBack(
    Boolean(state.selected || props.onClose),
    () => {
      if (state.selected) {
        state.setAdding(null)
        state.setSelectedId(null)
      } else {
        props.onClose?.()
      }
    }
  )

  return <OfflinePlaylistContent state={state} />
}
