# Game Settings (Teacher)

## Overview

The teacher setup page starts a game session. When it opens, the server creates a room and returns a 6-digit Game PIN. The teacher picks one or more premade decks, chooses whether to play too, and starts the session, which opens the teacher lobby.

## Route

- Path: `/admin/setup`
- File: `app/pages/admin/setup.vue`

## Features

- **Page Title**: "Stronger Twister".
- **Game PIN**: Requested from the server when the page loads and shown in a white pill with an offset shadow. "Generating..." shows until it arrives.
- **Deck Selection**: One checkbox per premade deck (`shared/decks`). The default deck (Stronger Women) starts checked. With no deck checked, the options get a red glow and "Select at least one deck." appears; its space is always reserved, so nothing moves.
- **Participate in game**: A checkbox styled like the deck options. Hovering it shows a "Teacher goes first" tooltip (on the "i" badge). When checked, a name input appears (up to 30 characters, default "Teacher").
- **Start Session! Button**: Saves the settings and opens the lobby. Disabled until a PIN exists, while no deck is checked, and while saving.
- **Error Handling**: "Failed to generate PIN. Please refresh the page." if the room cannot be created; "Failed to save the decks. Please try again." if saving fails.

## Components Used

- `HomeButton` (`app/components/HomeButton.vue`)
- `UTooltip` (Nuxt UI) for the "Teacher goes first" hint
- Plain HTML form elements with scoped CSS

## Implementation Details

On mount, `generateGamePin()` calls `POST /api/rooms/gamepin`. The server picks a random 6-digit code that no other room uses, stores a room in the in-memory `activeRooms` registry (`server/utils/rooms.ts`) with status `LOBBY`, no players and the default decks, and returns `{ gameCode }`. The page also accepts `pin` as the field name.

Start Session calls:

```text
PUT /api/rooms/<pin>/decks
{ "deckIds": ["stronger-women"], "teacherParticipates": true, "teacherName": "Ms. Lee" }
```

The server (`server/api/rooms/[pin]/decks.put.ts`):

1. Returns 404 if the room does not exist.
2. Returns 409 if the room has left `LOBBY` or a lobby has already registered as host: decks can only be chosen during setup.
3. Returns 400 unless `deckIds` names at least one known deck. Duplicates are removed.
4. If the teacher participates, puts a player with `isTeacher: true` at the front of the player list, so the teacher takes the first turn. Unchecking removes it again.

Only after this succeeds does the page go to the lobby.

Rooms live in server RAM, so they are lost when the server restarts and are not shared between server instances.

## Navigation

The homepage's **Teacher** button opens this page. Start Session goes to the teacher lobby at `/lobby?pin=<pin>`, described in [Gameplay](../../gameplay.md).
