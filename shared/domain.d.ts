import type {
  CatalogTrack,
  CatalogLibrary
} from './models.js'

export function isExternalCatalogId(
  id: unknown
): id is string

export function externalCatalogChoice(
  track: {
    id: string
    title: string
    artist: string
    sourceUrl?: string
    license?: string
  }
): CatalogTrack & { premium: true }

export function libraryChoices(
  library: CatalogLibrary | null
): CatalogTrack[]

export function mergeCatalogChoices<T extends { id: string }>(
  base: T[],
  saved: T[],
  external: T[],
  premium: boolean
): T[]

export const INSTALLATION_PATTERN: RegExp

export function formatInstallationId(
  bytes: Uint8Array
): string

export function hasEventControlCharacters(
  value: string
): boolean

export function isCoordinate(
  value: unknown,
  min: number,
  max: number
): value is number

export function hasAsciiControlCharacters(
  value: string
): boolean

export function trackIdentity(
  title: string,
  artist: string,
  collapseWhitespace?: boolean
): string

export function moveAdjacent<T>(
  items: readonly T[],
  item: T,
  direction: -1 | 1
): T[] | null

export function moveItemAt<T>(
  items: readonly T[],
  source: number,
  target: number
): T[] | null
