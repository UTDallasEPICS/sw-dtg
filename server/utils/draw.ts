import { cardsFor, type Card, type CardColor } from '#shared/decks'
import type { GameRoom } from './rooms'

const COLORS: CardColor[] = ['blue', 'yellow', 'red', 'purple']

function randomIndex(length: number): number {
  return Math.floor(Math.random() * length)
}

// Fisher-Yates shuffle of a copy
function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

// Picks a spin color, never the same one three times in a row
export function drawColor(room: GameRoom): CardColor {
  const [previous, last] = room.colorHistory ?? []
  const choices = last && previous === last ? COLORS.filter((color) => color !== last) : COLORS
  const color = choices[randomIndex(choices.length)]!

  room.colorHistory = [...(room.colorHistory ?? []), color].slice(-2)
  return color
}

// Takes the next card of a color. No card returns until the whole pile is used,
// then the pile is reshuffled.
export function drawCard(room: GameRoom, color: CardColor): Card | null {
  const piles = (room.drawPiles ??= {})
  const lastDrawn = (room.lastDrawn ??= {})
  let pile = piles[color]

  if (!pile?.length) {
    pile = piles[color] = shuffle(cardsFor(room.deckIds, color))

    // Don't open the new pile with the card that closed the old one
    if (pile.length > 1 && pile[0] === lastDrawn[color]) {
      const other = 1 + randomIndex(pile.length - 1)
      ;[pile[0], pile[other]] = [pile[other]!, pile[0]!]
    }
  }

  const card = pile.shift() ?? null
  if (card) lastDrawn[color] = card
  return card
}

// Clears everything left over from spins, for a new game
export function resetDraws(room: GameRoom): void {
  delete room.drawPiles
  delete room.lastDrawn
  delete room.colorHistory
  delete room.currentColor
  delete room.currentCard
}
