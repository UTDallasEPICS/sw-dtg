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

  const body = await readBody<{
    deckIds?: unknown
    teacherParticipates?: unknown
    teacherName?: unknown
  }>(event).catch(() => null)
  const deckIds = body?.deckIds

  if (!isValidDeckSelection(deckIds)) {
    throw createError({ statusCode: 400, statusMessage: 'Select at least one known deck' })
  }

  room.deckIds = [...new Set(deckIds)]

  const teacherParticipates = body?.teacherParticipates === true
  const rawName = typeof body?.teacherName === 'string' ? body.teacherName.trim().slice(0, 30) : ''
  const teacherName = rawName || 'Teacher'

  room.teacherParticipates = teacherParticipates
  room.teacherName = teacherName

  // Keep the teacher first in the queue when participation is enabled
  const existingTeacherIdx = room.players.findIndex((p) => p.isTeacher)
  if (teacherParticipates) {
    if (existingTeacherIdx === -1) {
      room.players.unshift({
        id: room.hostSocketId ?? 'teacher-pending',
        name: teacherName,
        cardsRead: 0,
        isTeacher: true,
      })
    } else {
      room.players[existingTeacherIdx]!.name = teacherName
    }
  } else if (existingTeacherIdx !== -1) {
    room.players.splice(existingTeacherIdx, 1)
  }

  return {
    deckIds: room.deckIds,
    teacherParticipates: room.teacherParticipates,
    teacherName: room.teacherName,
  }
})
