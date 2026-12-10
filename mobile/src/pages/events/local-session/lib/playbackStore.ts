// Separate playback state from navigation; only consumers of this store rerender.
export function createPlaybackStore<T>() {
  let snapshot: T | null = null
  const listeners = new Set<() => void>()

  function publish(value: T | null) {
    if (Object.is(snapshot, value)) return
    snapshot = value
    for (const listener of [...listeners]) listener()
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }

  return { getSnapshot: () => snapshot, subscribe, publish }
}

export type PlaybackStore<T> = ReturnType<typeof createPlaybackStore<T>>

export type PlaybackScope = { token: string; eventId: string }

export function samePlaybackScope(
  left: PlaybackScope | null,
  right: PlaybackScope | null
): boolean {
  return left === right || Boolean(left && right &&
    left.token === right.token && left.eventId === right.eventId)
}

export function activePlaybackScope(
  selected: PlaybackScope | null,
  token: string | null
): PlaybackScope | null {
  return selected && token && selected.token === token ? selected : null
}
