# Spinner (Game Page)

## Overview

The game page holds the spinner. Everyone in the room sees it. On their turn, a player spins the wheel, opens the card for the color it lands on, and then ends the turn. The teacher's screen can also skip a turn and remove players.

## Route

- Path: `/gamepage?pin=<pin>&name=<name>` (the teacher's URL has no name)
- File: `app/pages/gamepage.vue`

## Features

- **Turn banner**: "It's your turn! Spin the wheel!" for the active player. Everyone else sees "It's <name>'s turn! Waiting for your turn...".
- **Wheel**: Four quarters: blue, yellow, red and purple. Only the active player can spin, once per turn. The wheel turns for 2 seconds and lands on the color the server chose.
- **Selected color**: "Selected color is: <color>" after the spin.
- **Deck! Button**: Opens the card for this turn. Enabled for the active player once the wheel stops.
- **End Turn! Button**: Replaces Deck! after the card has been opened. Passes the turn to the next player.
- **Teacher only**:
  - **Skip Turn**: Replaces the buttons while it is someone else's turn.
  - **Players list**: Highlights the active player, with a × to remove each student.
- **Home button**: Asks "Leave the game?" before going home.

## Components Used

- `HomeButton` (`app/components/HomeButton.vue`)
- `useSpinState` (`app/composables/useSpinState.ts`), which shares the turn's color and card with the card page
- Plain HTML with scoped CSS. The wheel is a button styled as a four-color circle and rotated with a CSS transition.

## Implementation Details

The page never picks a color itself. Clicking the wheel sends `SPIN_REQUEST`. The server (`server/plugins/socket.io.ts` and `server/utils/draw.ts`) accepts it only from the active player, once per turn, while the game is playing. It picks a color (never the same one three times in a row) and the next card of that color from the selected decks. It then broadcasts `SPIN_RESULT` with the color and card to the whole room.

On `SPIN_RESULT` every screen stores the color and card with `useSpinState` and turns the wheel four full rotations plus the angle that puts the chosen quarter under the pointer.

Deck! opens `/Cards` with the PIN and name. End Turn! sends `END_TURN`, Skip Turn sends `SKIP_TURN`, and × sends `REMOVE_PLAYER`. The server answers with `TURN_UPDATE`, `ROSTER_UPDATE` and `PLAYER_REMOVED`, which update every screen. A rejected action (`SPIN_ERROR` or `ERROR`) shows an alert.

On load and on every reconnect the page sends `GET_GAME_STATE` with the PIN, the player's name and the saved `hostToken`. The server replies with `GAME_STATE`: the players, whose turn it is, this turn's spin and card, and whether this screen is the host. That is how a reload keeps the game where it was. A student who is no longer in the player list is sent back to `/player/join`.

## Navigation

- Arrives from the [Lobby](../Lobby/documentation.md) when the game starts, or from [Game Settings (Student)](<../Game%20Settings%20(Student)/documentation.md>) when joining mid-game.
- Deck! → [Card](../Card/documentation.md) (`/Cards`).
- See [Gameplay](../../gameplay.md) for the full event list and rules.
