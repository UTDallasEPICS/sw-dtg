# Game Settings (Student)

## Overview

The student join page lets a player enter a 6-digit Game PIN and a display name to join a Stronger Twister room. The server validates the PIN, checks that the game has not ended, and registers the student in the room's player list. The client then goes to the student lobby, or straight to the game page if the game has already started. Students do not need an account to join.

The page shares the room registry (`server/utils/rooms.ts`) with the teacher setup page.

## Route

- Path: `/player/join`
- File: `app/pages/player/join.vue`
- API: `POST /api/rooms/:pin/players`

## Features

- **Page Title**: "Stronger Twister".
- **Game PIN Input**: Accepts digits only, capped at 6 characters, with a numeric mobile keyboard (`inputmode="numeric"`).
- **Student Name Input**: Accepts a display name of up to 30 characters.
- **Input Validation**:
  - The Game PIN is required and must contain exactly 6 digits.
  - The student name is required, is trimmed before submission, and must not be blank.
  - Names longer than 30 characters are rejected.
  - Inline errors appear next to the relevant field on blur or submit.
- **Join Game! Button**: Submits the form. It is disabled while the request is in progress or while the inputs are invalid.
- **Loading State**: The button reads "Joining..." while the request is in progress; duplicate submissions are prevented.
- **Server Error Handling**: An error message appears above the button. The entered values are kept so the student can correct them and retry.
- **Successful Join**: The student is registered and goes to `/lobby/student?pin=<pin>&name=<name>`. If the game is already in progress, they go to `/gamepage?pin=<pin>&name=<name>` instead, and their name is saved in `sessionStorage` (`player_name_<pin>`).

## Components Used

- `HomeButton` (`app/components/HomeButton.vue`)
- Plain HTML form elements with scoped CSS (white card with an offset shadow)

## Implementation Details

### Join Page

`app/pages/player/join.vue` uses the Vue Composition API with `ref` and `computed` state for the PIN, name, field errors, server error, and request status.

The page performs client-side validation before sending anything to the server. On submit it calls:

```text
POST /api/rooms/<pin>/players
{ "name": "<trimmed student name>" }
```

The client only navigates after the server returns a successful response. If the request fails, the form stays on the page and remains editable.

### Player Registration API

`server/api/rooms/[pin]/players.post.ts` implements the registration endpoint.

Successful response — HTTP 201:

```json
{
  "pin": "123456",
  "player": { "id": "2b7c...", "name": "Alex", "cardsRead": 0 },
  "players": [
    { "id": "2b7c...", "name": "Alex", "cardsRead": 0 },
    { "id": "9f1a...", "name": "Sam", "cardsRead": 0 }
  ],
  "gameStarted": false,
  "status": "LOBBY"
}
```

Server-side behavior:

1. Validate that the route PIN contains exactly 6 digits.
2. Read and validate the request body; the name must be a string.
3. Trim the name, reject blank names, and reject names longer than 30 characters.
4. Look up the room in the shared `activeRooms` registry.
5. Reject the request if the room does not exist.
6. Reject the request if the room status is `FINISHED`. Joining a game in progress (`PLAYING`) is allowed.
7. Reject duplicate names within the same room using a case-insensitive comparison.
8. Append a new `Player` object (`id`, `name`, `cardsRead`) to the room's `players` array.
9. Send `ROSTER_UPDATE` over Socket.IO to everyone in the room, so the teacher's lobby updates live.
10. Return the PIN, the registered `Player`, the updated player list, `gameStarted`, and `status`.

The client never modifies room state directly.

### Error Responses

| Status | Code             | Meaning                                     |
| ------ | ---------------- | ------------------------------------------- |
| 400    | `INVALID_PIN`    | The PIN is not exactly 6 digits             |
| 400    | `INVALID_NAME`   | The name is missing, blank, or too long     |
| 404    | `ROOM_NOT_FOUND` | No room exists for the supplied PIN         |
| 409    | `ROOM_CLOSED`    | The game has ended (`FINISHED`)             |
| 409    | `DUPLICATE_NAME` | The name is already registered in this room |

The client maps these codes to student-friendly messages such as "Game not found. Check the PIN and try again." and "That name is already taken. Please choose another." Unknown failures fall back to "Unable to join the game right now. Please try again." (`ROOM_CLOSED` still shows "This game has already started or ended.", although a started game can now be joined.)

### Authentication

The app has no accounts or login, so no API route or page requires a session. Teachers and students reach their pages directly from the homepage, and `POST /api/rooms/:pin/players` is open like every other room route.

### Room Backend

Rooms live in an in-memory `Map` (`activeRooms`, `server/utils/rooms.ts`). The main fields are:

- `pin`, `createdAt`
- `status` (`LOBBY`, `PLAYING`, or `FINISHED`)
- `players` (`Player[]`; each player has `id`, `name`, `cardsRead`, and `isTeacher` for a participating teacher)
- `deckIds` (the decks chosen on the setup page)
- `hostSocketId` and `hostToken` (identify the teacher's connection, see [Gameplay](../../gameplay.md))
- `currentPlayer` (turn index) and the spin and draw state

Because the registry is in server RAM, rooms are lost when the server restarts and are not shared between multiple server instances.

## Navigation

The homepage's **Student** button opens this page. After a successful join, the student goes to the student lobby, or to the game page if the game is already running. Both are described in [Gameplay](../../gameplay.md).

## Out of Scope

- Room capacity limits and rate limiting
- Persistent or multi-server room storage
