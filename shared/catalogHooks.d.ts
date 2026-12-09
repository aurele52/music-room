type Hooks = {
  useState<T>(initial: T): [T, (next: T) => void]
  useRef<T>(initial: T): { current: T }
  useEffect(
    effect: () => void | (() => void),
    dependencies: readonly unknown[]
  ): void
}

type CatalogResult<T> = {
  userId?: string
  subscription?: string
  tracks: T[]
}

type CatalogAdapter<T> = {
  fetchBase(token: string): Promise<CatalogResult<T>>
  search(token: string, query: string): Promise<T[]>
  isCurrentToken?(token: string): boolean
  loadSaved(
    token: string,
    result: CatalogResult<T>,
    current: () => boolean,
    publish: (tracks: T[]) => void
  ): Promise<void>
  loadError(error: unknown): string
  searchError(error: unknown): string
  shortQueryMessage?: string
}

export function createUseCatalogChoices<T extends { id: string }>(
  hooks: Hooks,
  adapter: CatalogAdapter<T>
): (token: string) => {
  tracks: T[]
  premium: boolean
  error: string
  searching: boolean
  search(query: string): Promise<void>
}
