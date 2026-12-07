import type { Card, CardColor } from '#shared/decks'

// The color and card of the current turn's spin, as decided by the server.
// Shared by the game page and the card page.
export function useSpinState() {
  const selectedColor = useState<CardColor | null>('selectedColor', () => null)
  const currentCard = useState<Card | null>('currentCard', () => null)

  function setSpin(color: CardColor | null = null, card: Card | null = null) {
    selectedColor.value = color
    currentCard.value = card
  }

  return { selectedColor, currentCard, setSpin }
}
