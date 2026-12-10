import { useState } from 'react'
import { Share } from 'react-native'
import { Action, Notice } from '../../../ui/Controls'
import { buildEventLink } from '../../../shared/links/entryLinks'

export default function EventShare({ eventId }: { eventId: string }) {
  const [error, setError] = useState('')
  async function share() {
    setError('')
    try {
      const origin = process.env.EXPO_PUBLIC_APP_WEB_URL
      if (!origin) throw new Error('Adresse web de partage non configurée.')
      const link = buildEventLink(origin, eventId)
      await Share.share({ message: link })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Partage impossible.')
    }
  }
  return <><Action label="Partager l’événement" secondary onPress={() => { void share() }} />
    {error ? <Notice error>{error}</Notice> : null}</>
}
