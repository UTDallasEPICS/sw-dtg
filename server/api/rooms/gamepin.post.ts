import { DEFAULT_DECK_IDS } from '#shared/decks'

export default defineEventHandler(() => {
  while (true) {
    const gameCode = Math.floor(100000 + Math.random() * 900000).toString()
    if (!activeRooms.has(gameCode)) {
      activeRooms.set(gameCode, {
        pin: gameCode,
        hostSocketId: null,
        createdAt: Date.now(),
        status: 'LOBBY',
        players: [],
        deckIds: [...DEFAULT_DECK_IDS],
      })

      return { gameCode }
    }
  }
})
