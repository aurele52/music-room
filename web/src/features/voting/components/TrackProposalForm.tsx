import CatalogSelector from './CatalogSelector'
import type { TrackVoteState } from '../hooks/useTrackVote'

type Props = {
  state: TrackVoteState
  eventId: string
}

export default function TrackProposalForm({
  state, eventId
}: Props) {
  const {
    ranking, catalog, working, choices,
    selectedId, setSelectedId, propose
  } = state

  const available = catalog.filter(track =>
    !ranking.tracks.some(item =>
      item.title === track.title &&
      item.artist === track.artist
    )
  )

  const selected = available.find(track =>
    track.id === selectedId
  )

  if (!ranking.canParticipate || ranking.finished) return null

  return (
    <form
      className="track-form"
      onSubmit={event => {
        if (!selected) {
          event.preventDefault()
          return
        }

        void propose(event)
      }}
    >
      <h4>Proposer un morceau</h4>

      <CatalogSelector
        id={`catalog-${eventId}`}
        tracks={available}
        selectedId={selected?.id ?? ''}
        onSelect={setSelectedId}
        disabled={working}
        premium={choices.premium}
        searching={choices.searching}
        search={choices.search}
        error={choices.error}
      />

      {available.length === 0 && (
        <p className="notice">
          Aucun nouveau morceau disponible.
        </p>
      )}

      <button
        type="submit"
        disabled={
          !selected ||
          working ||
          ranking.tracks.length >= 100
        }
      >
        {working ? 'Enregistrement...' : 'Proposer ce morceau'}
      </button>
    </form>
  )
}
