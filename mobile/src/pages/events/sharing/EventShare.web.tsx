import { useState } from 'react'
import { Text } from 'react-native'
import { QRCodeSVG } from 'qrcode.react'
import { Action, Notice } from '../../../ui/Controls'
import { theme } from '../../../ui/theme'
import { buildEventLink } from '../../../shared/links/entryLinks'

export default function EventShare({ eventId }: { eventId: string }) {
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState('')
  let link = ''
  try {
    link = buildEventLink(process.env.EXPO_PUBLIC_APP_WEB_URL || window.location.origin, eventId)
  } catch { /* configuration invalide */ }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setMessage('Lien copié.')
    } catch { setMessage('Sélectionne le lien pour le copier.') }
  }
  return <>
    <Action label={visible ? 'Masquer le partage' : 'Partager l’événement'} secondary
      onPress={() => setVisible(value => !value)} />
    {visible ? link ? <>
      <QRCodeSVG value={link} size={192} marginSize={2} title="QR code de l’événement" />
      <Text selectable style={{ color: theme.text }}>{link}</Text>
      <Action label="Copier le lien" onPress={() => { void copy() }} />
      {message ? <Notice>{message}</Notice> : null}
      <Notice>Le lien ne donne aucune permission supplémentaire.</Notice>
    </> : <Notice error>Adresse de partage invalide.</Notice> : null}
  </>
}
