// @vitest-environment nuxt
//
// Component test for the home button (app/components/HomeButton.vue), shown in
// the top left of setup, lobby and game pages. navigateTo is mocked, so nothing
// is routed, and window.confirm is replaced so no dialog opens.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import HomeButton from '../../app/components/HomeButton.vue'

const { navigateToMock } = vi.hoisted(() => ({ navigateToMock: vi.fn() }))

mockNuxtImport('navigateTo', () => navigateToMock)

describe('home button (HomeButton.vue)', () => {
  // The test environment has no window.confirm, so provide a fake one
  const confirmSpy = vi.fn()

  beforeEach(() => {
    // Arrange: forget earlier navigations and stub the confirm dialog.
    navigateToMock.mockClear()
    confirmSpy.mockReset()
    vi.stubGlobal('confirm', confirmSpy)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is labelled "Home" for screen readers', async () => {
    // Act
    const wrapper = await mountSuspended(HomeButton)

    // Assert
    expect(wrapper.find('button[aria-label="Home"]').exists()).toBe(true)
  })

  it('goes to the homepage without asking', async () => {
    // Act
    const wrapper = await mountSuspended(HomeButton)
    await wrapper.get('button').trigger('click')

    // Assert
    expect(confirmSpy).not.toHaveBeenCalled()
    expect(navigateToMock).toHaveBeenCalledWith('/homepage')
  })

  it('stays put when the confirmation is cancelled', async () => {
    // Arrange
    confirmSpy.mockReturnValue(false)

    // Act
    const wrapper = await mountSuspended(HomeButton, {
      props: { confirmMessage: 'Leave the game?' },
    })
    await wrapper.get('button').trigger('click')

    // Assert
    expect(confirmSpy).toHaveBeenCalledWith('Leave the game?')
    expect(navigateToMock).not.toHaveBeenCalled()
  })

  it('goes to the homepage when the confirmation is accepted', async () => {
    // Arrange
    confirmSpy.mockReturnValue(true)

    // Act
    const wrapper = await mountSuspended(HomeButton, {
      props: { confirmMessage: 'Leave the game?' },
    })
    await wrapper.get('button').trigger('click')

    // Assert
    expect(navigateToMock).toHaveBeenCalledWith('/homepage')
  })
})
