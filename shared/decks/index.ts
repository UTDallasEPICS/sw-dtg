// The premade decks. To add one, create a JSON file in this folder and list it here.
import boundariesDeck from './boundaries.json'
import strongerWomenDeck from './stronger-women.json'

export type CardColor = 'blue' | 'yellow' | 'red' | 'purple'

export interface Card {
  question: string
  answer: string
}

export interface Deck {
  id: string
  name: string
  cards: Record<CardColor, Card[]>
}

export const decks: Deck[] = [strongerWomenDeck, boundariesDeck]

export const DEFAULT_DECK_IDS: string[] = [strongerWomenDeck.id]

// A selection is valid when it names at least one deck and every name is known.
export function isValidDeckSelection(ids: unknown): ids is string[] {
  return (
    Array.isArray(ids) && ids.length > 0 && ids.every((id) => decks.some((deck) => deck.id === id))
  )
}

// All the cards of one color across the selected decks.
export function cardsFor(deckIds: string[], color: CardColor): Card[] {
  return decks.filter((deck) => deckIds.includes(deck.id)).flatMap((deck) => deck.cards[color])
}
