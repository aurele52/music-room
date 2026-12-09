export function errorMessage(
  error: unknown,
  fallback?: string
): string

export function apiErrorDetails(
  payload: unknown,
  fallback: string
): {
  message: string
  code: string | undefined
}
