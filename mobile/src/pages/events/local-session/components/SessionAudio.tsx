import { Text, View } from 'react-native'
import { Notice } from '../../../../ui/Controls'
import { apiOrigin } from '../../../../shared/api/api'
import type { LiveSessionState } from '../hooks/useLiveSession'
import { useSessionAudio } from '../hooks/useSessionAudio'
import AudioProgress from './AudioProgress'
import SessionControls from './SessionControls'
import { styles } from './playerStyles'

function LocalAudio({ state, url }: { state: LiveSessionState; url: string }) {
  const playing = state.live?.state === 'PLAYING'
  const { status, error, update, duration, position, progress } = useSessionAudio({
    url, playing, canReportEnd: state.canOperate,
    onEnded: () => state.control('ended')
  })
  const retry = playing && status.isLoaded && !status.playing && !status.didJustFinish
    ? update : undefined

  return (
    <>
      <Notice>{!status.isLoaded ? 'Chargement du fichier audio…' : status.playing
        ? 'Audio en lecture' : playing ? 'Audio chargé, lecture inactive' : 'Audio en pause'}</Notice>
      <AudioProgress position={position} duration={duration} progress={progress} />
      {error ? <Notice error>{error}</Notice> : null}
      <SessionControls state={state} retry={retry} />
    </>
  )
}

export default function SessionAudio({ state }: { state: LiveSessionState }) {
  const { data, live, currentTrack } = state
  if (!data?.canControl || !live) return null

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Lecture audio locale</Text>
      {live.state !== 'STOPPED' && currentTrack?.audioUrl ? (
        <LocalAudio key={`${live.id}:${currentTrack.id}`} state={state}
          url={`${apiOrigin()}${currentTrack.audioUrl}`} />
      ) : (
        <>
          <Notice>{live.state === 'STOPPED' ? 'Session arrêtée.' : 'Aucun fichier audio disponible.'}</Notice>
          <SessionControls state={state} />
        </>
      )}
    </View>
  )
}
