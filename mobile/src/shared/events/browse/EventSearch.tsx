import { Action, Field } from '../../../ui/Controls'

interface Props {
  query: string
  setQuery: (value: string) => void
  location: string
  setLocation: (value: string) => void
  search: () => void
}

export default function EventSearch({
  query,
  setQuery,
  location,
  setLocation,
  search
}: Props) {
  return (
    <>
      <Field
        label="Rechercher une soirée"
        placeholder="Nom de l'événement"
        value={query}
        onChangeText={setQuery}
        returnKeyType="search"
        maxLength={80}
        onSubmitEditing={search}
      />
      <Field label="Filtrer par lieu" placeholder="Paris, Lyon…"
        value={location} onChangeText={setLocation} maxLength={120}
        returnKeyType="search" onSubmitEditing={search} />
      <Action label="Rechercher" onPress={search} />

    </>
  )
}
