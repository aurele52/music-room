// Stockage temporaire pour Expo Web.
// Les donnees restent limitees a la session du navigateur.
// Ne remplace pas un stockage securise natif.

export async function getItemAsync(
  key: string
): Promise<string | null> {
  return window.sessionStorage.getItem(key)
}

export async function setItemAsync(
  key: string,
  value: string
): Promise<void> {
  window.sessionStorage.setItem(key, value)
}

export async function deleteItemAsync(
  key: string
): Promise<void> {
  window.sessionStorage.removeItem(key)
}

export async function isAvailableAsync(): Promise<boolean> {
  try {
    return typeof window !== 'undefined' &&
      Boolean(window.sessionStorage)
  } catch {
    return false
  }
}
