import { useState } from 'react'
import type { CatalogTrack } from '../types'

type Props = {
  id: string
  tracks: CatalogTrack[]
  selectedId: string
  onSelect: (id: string) => void
  disabled: boolean
  premium?: boolean
  searching?: boolean
  error?: string
  search?: (query: string) => Promise<void>
}

export default function CatalogSelector({
  id, tracks, selectedId, onSelect, disabled,
  premium, searching, error, search
}: Props) {
  const [query, setQuery] = useState('')

  return (
    <>
      {premium && search && (
        <>
          <label htmlFor={`${id}-search`}>Recherche Wikimedia</label>
          <input
            id={`${id}-search`}
            value={query}
            maxLength={80}
            disabled={disabled || searching}
            onChange={event => setQuery(event.target.value)}
            placeholder="Piano, guitar, jazz..."
          />

          <button
            type="button"
            disabled={disabled || searching || query.trim().length < 2}
            onClick={() => {
              onSelect('')
              void search(query)
            }}
          >
            {searching ? 'Recherche...' : 'Rechercher'}
          </button>
        </>
      )}

      {error && <p className="notice">{error}</p>}

      <label htmlFor={id}>Catalogue audio</label>
      <select
        id={id}
        value={selectedId}
        required
        disabled={disabled}
        onChange={event => onSelect(event.target.value)}
      >
        <option value="">Choisir un morceau</option>
        {tracks.map(track => (
          <option key={track.id} value={track.id}>
            {track.title} — {track.artist}
            {track.premium ? ' — Premium' : ''}
          </option>
        ))}
      </select>
    </>
  )
}
