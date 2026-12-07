import { isValidDeckSelection } from '#shared/decks'
import { activeRooms } from '~~/server/utils/rooms'

/**
 * Save the teacher's deck selection to a room. Only allowed during setup, before
 * the teacher's lobby has registered as the room's host.
 */
export default defineEventHandler(async (event) => {
  const room = activeRooms.get(getRouterParam(event, 'pin') ?? '')

  if (!room) {
    throw createError({ statusCode: 404, statusMessage: 'Game not found' })
  }

  if (room.status !== 'LOBBY' || room.hostSocketId) {
    throw createError({ statusCode: 409, statusMessage: 'Decks can only be chosen during setup' })
  }

  const body = await readBody<{ deckIds?: unknown }>(event).catch(() => null)
  const deckIds = body?.deckIds

  if (!isValidDeckSelection(deckIds)) {
    throw createError({ statusCode: 400, statusMessage: 'Select at least one known deck' })
  }

  room.deckIds = [...new Set(deckIds)]

  return { deckIds: room.deckIds }
})
