// @vitest-environment nuxt
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import CardsPage from '../../app/pages/Cards/index.vue'

const { navigateToMock } = vi.hoisted(() => ({ navigateToMock: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateToMock)

describe('Cards page (Cards/index.vue) kick handling', () => {
  beforeEach(() => {
    navigateToMock.mockClear()
    vi.stubGlobal('alert', vi.fn())
  })

  it('redirects to /player/join when PLAYER_REMOVED targets the student viewing a card', async () => {
    const nuxtApp = useNuxtApp()
    const realSocket = nuxtApp.$socket as {
      id?: string
      on: (evt: string, cb: (data: unknown) => void) => void
      off: (evt: string, cb: (data: unknown) => void) => void
      emit: (evt: string, data?: unknown) => void
    }

    const handlers: Record<string, (data: unknown) => void> = {}
    ;(realSocket as unknown as { disconnect?: () => void }).disconnect?.()
    vi.spyOn(realSocket, 'on').mockImplementation((evt: string, cb: (data: unknown) => void) => {
      handlers[evt] = cb
      return realSocket
    })
    vi.spyOn(realSocket, 'emit').mockImplementation(() => realSocket)

    await mountSuspended(CardsPage, {
      route: '/Cards?pin=123456&name=Alice',
    })

    expect(handlers.PLAYER_REMOVED).toBeTypeOf('function')

    // Simulate host kicking Alice while her card is open (matched by playerName)
    handlers.PLAYER_REMOVED!({ playerId: 'any-sock-id', playerName: 'Alice' })

    expect(navigateToMock).toHaveBeenCalledWith('/player/join')
  }, 30000)

  it('redirects to /player/join when GAME_STATE shows the student was already removed', async () => {
    const nuxtApp = useNuxtApp()
    const realSocket = nuxtApp.$socket as {
      on: (evt: string, cb: (data: unknown) => void) => void
      emit: (evt: string, data?: unknown) => void
    }

    const handlers: Record<string, (data: unknown) => void> = {}
    ;(realSocket as unknown as { disconnect?: () => void }).disconnect?.()
    vi.spyOn(realSocket, 'on').mockImplementation((evt: string, cb: (data: unknown) => void) => {
      handlers[evt] = cb
      return realSocket
    })
    vi.spyOn(realSocket, 'emit').mockImplementation(() => realSocket)

    await mountSuspended(CardsPage, {
      route: '/Cards?pin=123456&name=Alice',
    })

    expect(handlers.GAME_STATE).toBeTypeOf('function')

    // Simulate reload where Alice is no longer in data.players
    handlers.GAME_STATE!({
      isHost: false,
      players: [{ id: 'sock-2', name: 'Bob', cardsRead: 0 }],
      currentColor: 'blue',
      currentCard: null,
    })

    expect(navigateToMock).toHaveBeenCalledWith('/player/join')
  }, 15000)
})
