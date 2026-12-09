import { serverFetch } from './serverConfiguration'

import {
  apiErrorDetails,
  type ApiError
} from '@music-room/shared'

export type { ApiError } from '@music-room/shared'
export { errorMessage } from '@music-room/shared'

async function requestJson<T>(
  path: string,
  options: RequestInit,
  fallback: string
): Promise<T> {
  const response = await serverFetch(
    `/api${path}`, options
  )

  const data: unknown = await response.json()

  if (!response.ok) {
    const details = apiErrorDetails(data, fallback)

    const error = new Error(
      details.message || fallback
    ) as ApiError

    error.code = details.code
    error.status = response.status

    throw error
  }

  return data as T
}

export function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  return requestJson<T>(
    path,
    {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    },
    'Erreur du serveur'
  )
}

export function createAuthenticatedRequest(
  token: string,
  jsonHeader = true,
  fallback = 'Erreur du serveur'
) {
  return function request<T>(
    path: string,
    method = 'GET',
    body?: unknown,
    signal?: AbortSignal
  ): Promise<T> {
    return requestJson<T>(
      path,
      {
        method,
        ...(signal ? { signal } : {}),
        headers: {
          Authorization: `Bearer ${token}`,
          ...(jsonHeader
            ? { 'Content-Type': 'application/json' }
            : {})
        },
        ...(body === undefined
          ? {}
          : { body: JSON.stringify(body) })
      },
      fallback
    )
  }
}
