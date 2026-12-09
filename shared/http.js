export function errorMessage(
  error, fallback = 'Une erreur est survenue'
) {
  return error instanceof Error ? error.message : fallback
}

export function apiErrorDetails(payload, fallback) {
  const data = payload && typeof payload === 'object'
    ? payload
    : {}

  return {
    message: typeof data.error === 'string'
      ? data.error
      : fallback,

    code: typeof data.code === 'string'
      ? data.code
      : undefined
  }
}
