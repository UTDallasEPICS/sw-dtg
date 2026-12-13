# Card

## Overview

The card page shows the question card drawn for this turn, in the color the spinner landed on. The player reads the question aloud, then taps the card to flip it and see the answer.

## Route

- Path: `/Cards?pin=<pin>&name=<name>`
- File: `app/pages/Cards/index.vue`

## Features

- **Card**: Shown in the drawn color. The front shows "Question" and the question.
- **Flip**: Tapping the card flips it to "Answer" and the answer. Tapping again flips it back. A new card always starts on the question side.
- **Readable text**: White text with a dark outline on blue, red and purple cards, and dark text on yellow cards.
- **Close (×)**: Returns to the game page. It is on both sides of the card.
- **Fallback text**: "Spin the wheel first to select a color." if no spin has happened yet.
- There are no instructions on this page yet.

## Components Used

- `useSpinState` (`app/composables/useSpinState.ts`), which holds the color and card from the game page's spin
- Plain HTML with scoped CSS. The flip is a CSS 3D rotation.

## Implementation Details

The card comes from the server, not the page. When the wheel is spun on the game page, the server sends the card with `SPIN_RESULT`, and `useSpinState` keeps it for this page.

On load and on every reconnect the page sends `GET_GAME_STATE`, the same as the game page. The server replies with this turn's color and card, so a reload shows the same card. The page also listens for `PLAYER_REMOVED`. A student who has been removed, or who is no longer in the player list, sees an alert and goes back to `/player/join`.

Closing the card goes back to `/gamepage` with the PIN and name. The game page then shows End Turn! instead of Deck!.

## Navigation

- Arrives from the [Spinner](../Spinner/documentation.md) page's Deck! button.
- × → [Spinner](../Spinner/documentation.md) (`/gamepage`).
- See [Gameplay](../../gameplay.md) for how cards are drawn.
