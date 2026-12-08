// @vitest-environment jsdom

import {
  afterEach, describe, expect, it, vi
} from 'vitest'

import {
  cleanup, render, waitFor
} from '@testing-library/react'

import KnownDevices from '../src/features/profile/KnownDevices'

import {
  browserLabel,
  getInstallationId,
  registerKnownDevice
} from '../src/services/knownDevices'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

describe('Appareils connus Web', () => {
  it('conserve un identifiant persistant', () => {
    const id = getInstallationId()

    expect(id).toHaveLength(36)
    expect(getInstallationId()).toBe(id)
  })

  it('identifie le navigateur sans envoyer son user agent', () => {
    expect(
      browserLabel('Mozilla/5.0 Linux Chrome/140')
    ).toBe('Chrome — Linux')

    expect(
      browserLabel('Mozilla/5.0 Windows Chrome/140 Edg/140')
    ).toBe('Edge — Windows')
  })

  it('affiche et identifie cet appareil', async () => {
    sessionStorage.setItem('token', 'token-test')

    const id = getInstallationId()

    const device = {
      installationId: id,
      platform: 'web',
      label: 'Navigateur test',
      version: '',
      firstSeenAt: '2026-01-01T10:00:00Z',
      lastSeenAt: '2026-01-01T12:00:00Z'
    }

    const fetchMock = vi.fn(async (
      _url: RequestInfo | URL,
      init?: RequestInit
    ) => {
      return Response.json(
        init?.method === 'PUT'
          ? { device }
          : { devices: [device] }
      )
    })

    vi.stubGlobal('fetch', fetchMock)

    const view = render(
      <KnownDevices token="token-test" />
    )

    await waitFor(() => {
      expect(view.getByText('Cet appareil')).toBeTruthy()
      expect(view.getByText('Navigateur test')).toBeTruthy()
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('refuse une inscription depuis une ancienne session', async () => {
    sessionStorage.setItem('token', 'nouveau-token')

    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      registerKnownDevice('ancien-token')
    ).rejects.toThrow('Session modifiée')

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
