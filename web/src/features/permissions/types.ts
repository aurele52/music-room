export type { MusicAccessPolicy as Policy } from '@music-room/shared'

export type { MusicPolicies as Policies } from '@music-room/shared'

export type { MusicPolicyForm as FormState } from '@music-room/shared'

export type Props = {
  eventId: string
  token: string
  onAuthError: (error: unknown) => boolean
}
