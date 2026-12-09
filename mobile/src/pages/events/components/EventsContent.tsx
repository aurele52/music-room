import EventPagination from '../../../shared/events/browse/EventPagination'
import { ActivityIndicator } from 'react-native'
import { Screen } from '../../../ui/Screen'
import { Action, Notice } from '../../../ui/Controls'
import { theme } from '../../../ui/theme'
import type { EventsState } from '../../../shared/events/browse/useEvents'
import EventList from '../../../shared/events/browse/EventList'
import EventSearch from '../../../shared/events/browse/EventSearch'
import EventNavigation from './EventNavigation'

export default function EventsContent({
  state
}: { state: EventsState }) {
  const {
    events,
    mine,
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
    load,
    logout
  } = state

  return (
    <Screen
      title="Événements"
      subtitle="Découvre les soirées publiques et retrouve les tiennes."
    >


      <EventNavigation />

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

      <EventList
        title="Mes événements organisés"
        events={mine}
        loading={loading}
        emptyMessage="Tu n’organises pas encore d’événement."
      />

      <Action
        label="Se déconnecter"
        secondary
        onPress={() => { void logout() }}
      />
    </Screen>
  )
}
