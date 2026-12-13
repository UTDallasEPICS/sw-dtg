# Gameplay

## Overview

After setup and joining, everyone waits in a lobby until the teacher starts the game. Players then take turns: the active player spins the wheel, the server picks a color and a card from the chosen decks, the player opens the card, flips it to see the answer, and ends their turn. The teacher's screen can skip a turn or remove a player.

Everything that changes the game happens on the server (`server/plugins/socket.io.ts`) and reaches every device in the room over Socket.IO, so all screens agree on whose turn it is, the color and the card.

## Pages

Each page has its own guide in `docs/pages/`. An implementation plan exists only where a page has one.

| Page                    | Path             | File                          | Documentation                                                            | Implementation                                                             |
| ----------------------- | ---------------- | ----------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Homepage                | `/homepage`      | `app/pages/homepage.vue`      | [documentation.md](pages/Homepage/documentation.md)                      | [implementation.md](pages/Homepage/implementation.md)                      |
| Game Settings (Teacher) | `/admin/setup`   | `app/pages/admin/setup.vue`   | [documentation.md](<pages/Game%20Settings%20(Teacher)/documentation.md>) | None                                                                       |
| Game Settings (Student) | `/player/join`   | `app/pages/player/join.vue`   | [documentation.md](<pages/Game%20Settings%20(Student)/documentation.md>) | [implementation.md](<pages/Game%20Settings%20(Student)/implementation.md>) |
| Lobby (teacher)         | `/lobby`         | `app/pages/lobby/index.vue`   | [documentation.md](pages/Lobby/documentation.md)                         | None                                                                       |
| Lobby (student)         | `/lobby/student` | `app/pages/lobby/student.vue` | [documentation.md](pages/Lobby/documentation.md)                         | None                                                                       |
| Spinner (game page)     | `/gamepage`      | `app/pages/gamepage.vue`      | [documentation.md](pages/Spinner/documentation.md)                       | None                                                                       |
| Card                    | `/Cards`         | `app/pages/Cards/index.vue`   | [documentation.md](pages/Card/documentation.md)                          | None                                                                       |

The lobby, game and card pages take `?pin=<pin>`; student pages also take `&name=<name>`.

## Lobbies

See [Lobby](pages/Lobby/documentation.md) for the page details.

**Teacher lobby** (`/lobby?pin=<pin>`): shows the Room PIN and a live list of joined players, each with a × to remove them. The participating teacher, if any, is listed but cannot be removed. **Start Game!** is disabled until at least one player is in the list. Without a PIN in the URL the page goes back to `/admin/setup`.

On load the page sends `REGISTER_HOST`. The server records this socket as the room's host, creates a `hostToken`, and sends it back in `HOST_REGISTERED`; the page keeps it in `sessionStorage` (`host_token_<pin>`). After that, deck settings can no longer change (see [Game Settings (Teacher)](<pages/Game%20Settings%20(Teacher)/documentation.md>)).

**Student lobby** (`/lobby/student?pin=<pin>&name=<name>`): shows the joined players while the student waits. Without a PIN or name the page goes to `/player/join`. On load it sends `PLAYER_JOIN`, which ties the student's player record to this socket and puts it in the room's channel. If the game is already running, the server replies with `GAME_STARTED` and the student goes straight to the game.

Leaving the student lobby (Home button, back, closing the tab) removes the student from the list while the room is still in `LOBBY`. Once the game has started, leaving a page removes nobody.

## Starting the game

**Start Game!** sends `START_GAME`. Only the host socket may do this. The server sets the room to `PLAYING`, gives the first turn to player 0 (the teacher, if participating), clears any earlier draws, and broadcasts `GAME_STARTED`. Every lobby then opens `/gamepage`. Students' names are saved in `sessionStorage` (`player_name_<pin>`) so a reload keeps them.

## Game page

See [Spinner](pages/Spinner/documentation.md) for the page details.

- **Turn banner**: "It's your turn! Spin the wheel!" for the active player, otherwise "It's <name>'s turn! Waiting for your turn...".
- **Wheel**: Four quarters: blue, yellow, red and purple. Only the active player can spin, once per turn. The spin animation lands on the color the server chose.
- **Selected color**: "Selected color is: <color>" after a spin.
- **Deck!**: Opens the card for this turn (`/Cards`). Enabled for the active player after the spin finishes.
- **End Turn!**: Replaces Deck! after the card was opened. Sends `END_TURN`.
- **Teacher (host) only**: **Skip Turn** replaces the buttons while it is someone else's turn, and a **Players** list highlights the active player with a × to remove each student.

## Spinning and drawing cards

`SPIN_REQUEST` is accepted only from the active player, while the game is `PLAYING`, once per turn. The server (`server/utils/draw.ts`):

- **Color**: picks one of the four at random, but never the same color three times in a row.
- **Card**: takes the next card of that color from a shuffled pile of the selected decks' cards. No card comes back until the whole pile has been used; then the pile is reshuffled, never starting with the card that ended the last pile.

It broadcasts `SPIN_RESULT` (`color`, `card`, `player`) to the room. A second spin is refused for 2 seconds while the wheel turns, and until the next turn.

## Card page

See [Card](pages/Card/documentation.md) for the page details.

The card, in the color drawn, shows "Question" and the question. Tapping it flips to "Answer". Text is white with a dark outline on blue, red and purple cards and dark on yellow. The × returns to the game page. On reload it asks the server for the current card (`GET_GAME_STATE`), so it shows the same one.

## Ending, skipping and removing

- **End turn** (`END_TURN`): the active player after spinning, or the host at any time. The turn moves to the next player in the list, wrapping around, and the server broadcasts `TURN_UPDATE`.
- **Skip turn** (`SKIP_TURN`): host only. Moves the turn on without a spin.
- **Remove player** (`REMOVE_PLAYER`): host only, in the lobby or mid-game. The server broadcasts `PLAYER_REMOVED` and the new roster; the removed student sees "You have been removed from the game by the teacher." and goes to `/player/join`. If it was their turn, the turn passes to the next player.

There is no End Game button or end-of-game screen yet. The room stays `PLAYING` and its PIN keeps working until the server restarts.

## Reloads and reconnects

When the game or card page loads, and whenever the socket reconnects, it sends `GET_GAME_STATE` with the PIN, the student's name and the saved `hostToken`. The server rejoins the socket to the room, re-binds the player record (and the host, if the token matches), and replies with `GAME_STATE`: players, whose turn it is, the spin and card of this turn, and whether this socket is the host. A student who is no longer in the player list is sent back to `/player/join`.

## Socket.IO events

Client → server:

| Event            | Sent by          | Purpose                               |
| ---------------- | ---------------- | ------------------------------------- |
| `REGISTER_HOST`  | Teacher lobby    | Become the room's host                |
| `PLAYER_JOIN`    | Student lobby    | Join the room channel                 |
| `LEAVE_ROOM`     | Student lobby    | Leave the room before the game starts |
| `START_GAME`     | Teacher lobby    | Start the game (host only)            |
| `SPIN_REQUEST`   | Game page        | Spin (active player only)             |
| `END_TURN`       | Game page        | End the turn (active player or host)  |
| `SKIP_TURN`      | Game page        | Skip the active player (host only)    |
| `REMOVE_PLAYER`  | Lobby, game page | Remove a student (host only)          |
| `GET_GAME_STATE` | Game, card page  | Resync after a load or reconnect      |

Server → client: `HOST_REGISTERED`, `ROSTER_UPDATE` (the player list, sent on every change), `JOIN_SUCCESS`, `JOIN_ERROR`, `GAME_STARTED`, `SPIN_RESULT`, `SPIN_ERROR`, `TURN_UPDATE`, `PLAYER_REMOVED`, `GAME_STATE`, `ERROR`.

The server also handles `RECONNECT_PLAYER`, which works like `GET_GAME_STATE`; no page sends it at the moment.

## Decks

The premade decks are JSON files in `shared/decks/`, listed in `shared/decks/index.ts`. Each card has a `question` and an `answer`, grouped by color (`blue`, `yellow`, `red`, `purple`). To add a deck, add a JSON file there and list it in `decks`.

## Limitations

- Rooms are kept in server memory: a restart ends every game, and rooms are not shared between server instances.
- No End Game button (see above), scores or `cardsRead` tracking yet (the field exists but is never incremented).
