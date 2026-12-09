// Logique pure, sans dependance de plateforme.

export function isExternalCatalogId(id) {
  return typeof id === 'string' &&
    /^wikimedia-[0-9]{1,15}$/.test(id)
}

export function externalCatalogChoice(track) {
  return {
    id: track.id,
    title: track.title,
    artist: track.artist,
    premium: true,
    sourceUrl: track.sourceUrl,
    license: track.license,
    audioUrl: `/api/audio/${track.id}.wav`
  }
}

export function libraryChoices(library) {
  if (
    !library ||
    library.subscription !== 'PREMIUM' ||
    !Array.isArray(library.tracks)
  ) return []

  return library.tracks
    .filter(track =>
      track.premium && isExternalCatalogId(track.id)
    )
    .map(externalCatalogChoice)
}

export function mergeCatalogChoices(
  base, saved, external, premium
) {
  return Array.from(new Map([
    ...base,
    ...(premium ? [...saved, ...external] : [])
  ].map(track => [track.id, track])).values())
}

export const INSTALLATION_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function formatInstallationId(bytes) {
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128

  const hex = Array.from(bytes)
    .map(value => value.toString(16).padStart(2, '0'))
    .join('')

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20)
  ].join('-')
}

export function hasEventControlCharacters(value) {
  return [...value].some(character => {
    const code = character.charCodeAt(0)
    return code < 32 && code !== 10
  })
}

export function isCoordinate(value, min, max) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min && value <= max
}

export function hasAsciiControlCharacters(value) {
  return [...value].some(character => {
    const code = character.charCodeAt(0)
    return code < 32 || code === 127
  })
}

export function trackIdentity(title, artist, collapseWhitespace = false) {
  const normalize = value => {
    if (collapseWhitespace) {
      value = value.trim().replace(/\s+/gu, ' ')
    }

    return value.normalize('NFKC').trim().toLowerCase()
  }

  return JSON.stringify([normalize(title), normalize(artist)])
}

// Déplacer un élément sans modifier le tableau original.
export function moveItemAt(items, source, target) {
  if (
    !Number.isInteger(source) ||
    !Number.isInteger(target) ||
    source < 0 ||
    target < 0 ||
    source >= items.length ||
    target >= items.length ||
    source === target
  ) return null

  const result = [...items]
  const [item] = result.splice(source, 1)
  result.splice(target, 0, item)

  return result
}

export function moveAdjacent(items, item, direction) {
  const index = items.indexOf(item)
  return moveItemAt(items, index, index + direction)
}
