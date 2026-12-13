# Lobby

## Overview

The lobby is where everyone waits after setup or joining. The teacher's lobby shows the Room PIN and the players who have joined, and the teacher starts the game from there. The student's lobby shows the same player list and a welcome message until the game starts.

## Routes

| Path                                   | File                          | Who     |
| -------------------------------------- | ----------------------------- | ------- |
| `/lobby?pin=<pin>`                     | `app/pages/lobby/index.vue`   | Teacher |
| `/lobby/student?pin=<pin>&name=<name>` | `app/pages/lobby/student.vue` | Student |

## Features

### Teacher lobby

- **Room PIN**: Shown under the title so students can join.
- **Player list**: Updates live as students join or leave. "Waiting for players to join..." shows while it is empty.
- **Remove (×)**: Each student has a × button that removes them. A participating teacher is listed but has no ×.
- **Start game! Button**: Starts the game for everyone. Disabled until at least one player is in the list.
- **Home button**: Asks "Leave the lobby? Students will be left waiting." before going home.

### Student lobby

- **Player list**: The same live list, without remove buttons.
- **Welcome card**: "Welcome <name>!" and "waiting for game to start".
- **Home button**: Asks "Leave the lobby?" before going home.

## Components Used

- `HomeButton` (`app/components/HomeButton.vue`)
- Plain HTML with scoped CSS (white player pills on the butter-yellow background)

## Implementation Details

Both pages use the shared Socket.IO client from `app/plugins/socket.client.ts`. The server side is `server/plugins/socket.io.ts`.

**Teacher lobby.** Without a PIN in the URL the page goes back to `/admin/setup`. On load, and on every reconnect, it sends `REGISTER_HOST`. The server records this socket as the host and replies with `HOST_REGISTERED` and a `hostToken`, which the page keeps in `sessionStorage` (`host_token_<pin>`). The game and card pages send this token so the teacher stays host after a reload. Once a host is registered, the deck settings can no longer change. Start game! sends `START_GAME`, and × sends `REMOVE_PLAYER`. Both are accepted only from the host.

**Student lobby.** Without a PIN or name the page goes to `/player/join`. On load it sends `PLAYER_JOIN`, which ties the student's player record (created by the join page) to this socket. Leaving the page sends `LEAVE_ROOM`, which removes the student while the room is still in the lobby. A removed student sees an alert and goes back to `/player/join`.

**Starting.** On `START_GAME` the server sets the room to `PLAYING`, gives the first turn to the first player (the teacher, if playing), and broadcasts `GAME_STARTED`. Both lobbies then open `/gamepage`. The student's name is saved in `sessionStorage` (`player_name_<pin>`) so a reload keeps it. A student who joins after the game has started skips the lobby and goes straight to the game page.

Both pages listen for `ROSTER_UPDATE`, which the server sends on every change to the player list.

## Navigation

- Teacher arrives from [Game Settings (Teacher)](<../Game%20Settings%20(Teacher)/documentation.md>). Student arrives from [Game Settings (Student)](<../Game%20Settings%20(Student)/documentation.md>).
- Start game! → [Spinner](../Spinner/documentation.md) (`/gamepage`) for everyone.
- See [Gameplay](../../gameplay.md) for how the whole game fits together.
