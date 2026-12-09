import { Text, View } from 'react-native'
import { Action } from '../../../ui/Controls'
import { theme } from '../../../ui/theme'

export default function EventPagination({ page, hasMore, loading, setPage }: {
  page: number
  hasMore: boolean
  loading: boolean
  setPage: (page: number) => void
}) {
  if (page === 1 && !hasMore) return null

  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <Action label="Précédent" secondary disabled={loading || page <= 1}
        onPress={() => setPage(Math.max(1, page - 1))} />
      <Text style={{ color: theme.text }}>Page {page}</Text>
      <Action label="Suivant" secondary disabled={loading || !hasMore || page >= 50}
        onPress={() => setPage(Math.min(50, page + 1))} />
    </View>
  )
}
