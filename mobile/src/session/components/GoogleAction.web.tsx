import { useCallback, useEffect, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { GoogleLogin } from '@react-oauth/google'
import { Notice } from '../../ui/Controls'
import type { GoogleActionProps } from './GoogleAction'

function BrowserGoogleButton({ onCredential, onError }: GoogleActionProps) {
  const active = useRef(false)

  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])

  return (
    <GoogleLogin
      onSuccess={response => {
        if (!active.current) return
        if (response.credential) onCredential(response.credential)
        else onError('Jeton Google introuvable.')
      }}
      onError={() => {
        if (active.current) onError('Connexion Google impossible.')
      }}
    />
  )
}

export default function GoogleAction(props: GoogleActionProps) {
  const [focused, setFocused] = useState(false)

  useFocusEffect(useCallback(() => {
    setFocused(true)
    return () => setFocused(false)
  }, []))

  if (!process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) {
    return <Notice>Connexion Google non configurée.</Notice>
  }

  return focused && !props.disabled ? <BrowserGoogleButton {...props} /> : null
}
