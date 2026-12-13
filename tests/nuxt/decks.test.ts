// @vitest-environment nuxt
//
// Tests for the premade decks (shared/decks) and the deck multiselect on the
// setup page. The room API is mocked, so no server or network is involved.

import { describe, it, expect, vi } from 'vitest'
import { mockNuxtImport, mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { cardsFor, decks, isValidDeckSelection, type CardColor } from '../../shared/decks'
import Setup from '../../app/pages/admin/setup.vue'

const { navigateToMock } = vi.hoisted(() => ({ navigateToMock: vi.fn() }))

mockNuxtImport('navigateTo', () => navigateToMock)

registerEndpoint('/api/rooms/gamepin', { method: 'POST', handler: () => ({ gameCode: '123456' }) })
registerEndpoint('/api/rooms/123456/decks', { method: 'PUT', handler: () => ({}) })

const colors: CardColor[] = ['blue', 'yellow', 'red', 'purple']

describe('premade decks', () => {
  it('has 10 cards per color in the Boundaries & Respect deck', () => {
    for (const color of colors) {
      expect(cardsFor(['boundaries'], color)).toHaveLength(10)
    }
  })

  it('repeats no question across decks', () => {
    const questions = decks.flatMap((deck) =>
      Object.values(deck.cards).flatMap((cards) => cards.map((card) => card.question))
    )
    expect(new Set(questions).size).toBe(questions.length)
  })

  it('combines the cards of every selected deck', () => {
    expect(cardsFor(['stronger-women', 'boundaries'], 'purple')).toHaveLength(18)
  })

  it('rejects empty and unknown selections', () => {
    expect(isValidDeckSelection([])).toBe(false)
    expect(isValidDeckSelection(['missing'])).toBe(false)
    expect(isValidDeckSelection('stronger-women')).toBe(false)
    expect(isValidDeckSelection(['stronger-women', 'boundaries'])).toBe(true)
  })
})

describe('deck selection (admin/setup.vue)', () => {
  it('requires at least one deck to start the session', async () => {
    // The page's tooltip needs <UApp> around it, which a bare mount lacks
    const wrapper = await mountSuspended(Setup, {
      global: { stubs: { UTooltip: { template: '<slot />' } } },
    })
    await flushPromises()

    const [first, second] = wrapper.findAll<HTMLInputElement>('input[type="checkbox"]')
    const start = wrapper.get('button.start-session-btn')
    expect(first!.element.checked).toBe(true)

    await first!.setValue(false)
    expect(start.attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('Select at least one deck.')

    await second!.setValue(true)
    await vi.waitFor(() => expect(start.attributes('disabled')).toBeUndefined())

    await start.trigger('click')
    await vi.waitFor(() => expect(navigateToMock).toHaveBeenCalledWith('/lobby?pin=123456'))
  })
})
