import { Action } from '../../ui/Controls'

export interface GoogleActionProps {
  label: string
  disabled: boolean
  onNativePress: () => void
  onCredential: (credential: string) => void
  onError: (message: string) => void
}

export default function GoogleAction({ label, disabled, onNativePress }: GoogleActionProps) {
  return (
    <Action label={label} secondary disabled={disabled} onPress={onNativePress} />
  )
}
