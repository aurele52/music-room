import EventPagination from '../../shared/events/browse/EventPagination'
import { ActivityIndicator } from 'react-native'
import { Authenticated } from '../../session/Authenticated'
import { useEvents } from '../../shared/events/browse/useEvents'
import EventSearch from '../../shared/events/browse/EventSearch'
import EventList from '../../shared/events/browse/EventList'
import { Screen } from '../../ui/Screen'
import { Action, Notice } from '../../ui/Controls'
import { theme } from '../../ui/theme'

function DiscoverContent() {
  const {
    events,
    query,
    setQuery,
    activeQuery,
    search,
    location,
    setLocation,
    page,
    setPage,
    hasMore,
    loading,
    error,
    load
  } = useEvents()

  return (
    <Screen
      title="Découvrir"
      subtitle="Trouve des événements musicaux publics."
    >
      <EventSearch
        query={query}
        setQuery={setQuery}
        search={search}
        location={location}
        setLocation={setLocation}
      />

      {loading ? (
        <ActivityIndicator color={theme.primary} />
      ) : null}

      {error ? (
        <>
          <Notice error>{error}</Notice>
          <Action
            label="Réessayer"
            secondary
            onPress={() => { void load(activeQuery) }}
          />
        </>
      ) : null}

      <EventList
        title="Événements publics"
        events={events}
        loading={loading}
        emptyMessage="Aucun événement trouvé."
      />
      <EventPagination page={page} hasMore={hasMore} loading={loading} setPage={setPage} />
    </Screen>
  )
}

export default function DiscoverScreen() {
  return (
    <Authenticated>
      <DiscoverContent />
    </Authenticated>
  )
}
