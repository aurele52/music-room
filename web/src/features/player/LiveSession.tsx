import { useState } from 'react'
import PlaylistEditor from '../playlists/PlaylistEditor'
import { EventShare } from '../events/sharing/EventShare'
import SessionControls from './components/SessionControls'
import { useLiveSession } from './hooks/useLiveSession'
import type { Props } from './types'

export default function LiveSession(props: Props) {
  return (
    <SessionContent
      key={`${props.eventId}:${props.token}`}
      {...props}
    />
  )
}


function SessionContent(props: Props) {
  const state = useLiveSession(props)
  const [editing, setEditing] = useState(false)
  const { eventId } = props
  const { data, session, loading, error, disabled, start } = state

  return (
    <section className="music-live-session">
      <h3>Session musicale</h3>

      <EventShare eventId={eventId} />

      {loading && <p>Chargement...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !session && (
        <p>Aucune session musicale n'a encore été lancée.</p>
      )}

      {data.finished && <p>Événement terminé.</p>}

      {data.canControl && (
        <button disabled={disabled} onClick={start}>
          {session
            ? 'Relancer depuis le classement'
            : 'Démarrer depuis le classement'}
        </button>
      )}

      <SessionControls state={state} />

      <button
        type="button"
        className="secondary"
        onClick={() => setEditing(value => !value)}
      >
        {editing
          ? 'Fermer les playlists'
          : 'Afficher les playlists'}
      </button>

      {editing && (
        <PlaylistEditor
          {...props}
          canPrepareSession={data.canControl}
        />
      )}

      <p className="notice">
        {session?.sourcePlaylistId
          ? 'La suite suit l’ordre actuel de la playlist.'
          : 'Le prochain morceau est choisi selon les votes.'}
        Les morceaux du catalogue sont diffusés sur le lecteur de l’organisateur.
      </p>
    </section>
  )
}
