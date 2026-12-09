// server/utils/rooms.ts
import type { Card, CardColor } from '#shared/decks'

export interface Player {
  id: string
  name: string
  cardsRead: number
  isTeacher?: boolean
}

export interface GameRoom {
  pin: string
  hostSocketId: string | null
  hostToken?: string
  teacherParticipates?: boolean
  teacherName?: string
  createdAt: number
  status: 'LOBBY' | 'PLAYING' | 'FINISHED'
  players: Player[] // <-- Make sure this is Player[], NOT string[]
  deckIds: string[]
  currentPlayer?: number


 // Add these:
  hasSpunThisTurn?: boolean
  isSpinning?: boolean

  // Card draws, see server/utils/draw.ts
  drawPiles?: Partial<Record<CardColor, Card[]>> // cards left, in draw order
  lastDrawn?: Partial<Record<CardColor, Card>>
  colorHistory?: CardColor[] // the last two spin colors
  currentColor?: CardColor // this turn's spin
  currentCard?: Card | null
}

export const activeRooms = new Map<string, GameRoom>()

