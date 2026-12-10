import { Text, View } from 'react-native'
import { Notice } from '../../../../ui/Controls'
import type { LiveSessionState } from '../hooks/useLiveSession'
import { usePlaybackAudio } from '../PlaybackProvider'
import AudioProgress from './AudioProgress'
import SessionControls from './SessionControls'
import { styles } from './playerStyles'

export default function SessionAudio({ state }: { state: LiveSessionState }) {
  const audio = usePlaybackAudio()
  const { data, live, currentTrack } = state
  if (!data?.canControl || !live) return null
  const playing = live.state === 'PLAYING'
  const ready = live.state !== 'STOPPED' && currentTrack?.audioUrl
  const current = audio?.trackKey === `${live.id}:${currentTrack?.id}` ? audio : null
  const retry = playing && current?.status.isLoaded && !current.status.playing &&
    !current.status.didJustFinish ? current.update : undefined
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Lecture audio locale</Text>
      {ready ? (
        <>
          <Notice>{!current?.status.isLoaded ? 'Chargement du fichier audio…' : current.status.playing
            ? 'Audio en lecture' : playing ? 'Audio chargé, lecture inactive' : 'Audio en pause'}</Notice>
          <AudioProgress position={current?.position ?? 0} duration={current?.duration ?? 0}
            progress={current?.progress ?? 0} />
          {current?.error ? <Notice error>{current.error}</Notice> : null}
          <SessionControls state={state} retry={retry} />
        </>
      ) : (
        <>
          <Notice>{live.state === 'STOPPED' ? 'Session arrêtée.' : 'Aucun fichier audio disponible.'}</Notice>
          <SessionControls state={state} />
        </>
      )}
    </View>
  )
}
