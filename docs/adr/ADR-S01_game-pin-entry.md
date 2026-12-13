# ADR S01: Game Entry via Game PIN Instead of Traditional Login

- **Status:** Accepted
- **Deciders:** Anvitha, Teena (decision owner), Jarir, Nithin
- **Date:** 2026-10-15 (mentor review 2026-10-18)

Copied from the team's course ADR submission. Section 5 notes what was built since.

---

## 1. Context & Problem Statement

A teacher (facilitator) creates a game session, and at least one student joins it. The players are
young teens, often in group therapy, and many of them do not have a personal email address. An
account-based login would keep some of them out of the game.

---

## 2. Decision Drivers (Goals & Constraints)

- **R-03:** The homepage supports separate teacher and student setup. The teacher must set up and
  control the game from their own page.
- **C01:** Pages load in under one second, so a student should reach the lobby in under a second.
- **Privacy:** The sponsor does not want players tracked, and players must not meet strangers.

---

## 3. Options Considered

### Option 1: Game rooms

Players are placed into random rooms.

- **Pros:** Players can find others to play with online.
- **Cons:** Players could meet strangers and share personal information.

### Option 2: Login system

Players and the teacher create accounts.

- **Pros:** Statistics, questions and answers could be saved over time.
- **Cons:** Players may not have email. The sponsor does not want statistics tracked. It adds
  complexity that is out of scope.

### Option 3: Game PIN

The teacher gives players a PIN to enter.

- **Pros:** Easy to share. The teacher decides who joins. Works for anyone with a device.
- **Cons:** A short PIN can be guessed (mitigated by using more than 3 digits). A PIN can be passed
  to someone not invited (mitigated by the teacher removing that player).

---

## 4. Decision & Justification

**Chosen Option:** Option 3, Game PIN.

The teacher's setup generates a random 6-digit PIN. Students enter the PIN and a display name to
join the game's Socket.IO room, with no account.

### Rationale

The sponsor, Dr. Brooke Jones, confirmed that teens are the main audience and asked for an adult
facilitator to supervise discussion of sensitive topics. Random game rooms were too risky for that.
A PIN keeps the teacher separate from the players and lets only people who can see the PIN join.
Online play stays possible: the teacher can share the PIN over Teams, Zoom or a similar app.

---

## 5. Consequences & Next Steps

### Positive Consequences

Players need no email or account, and no personal data is stored. Joining by PIN is familiar from
similar classroom games. After this decision the template's sign-in, email codes and database were
removed (see the change log in [`requirements.md`](../../requirements.md)).

### Negative Consequences / Trade-offs

There are no saved statistics or history between games. A PIN can be guessed or shared, so the
teacher has to watch the player list and remove anyone uninvited.

### Action Items

| Follow-up                                                                           | Owner         | Status (2026-12-13)                                                                                                 |
| ----------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------- |
| Bind Socket.IO events to the PIN's room, so host announcements reach only that room | Jarir, Nithin | Done. Events go to `io.to(pin)` in `server/plugins/socket.io.ts`, covered by `tests/server/room-flow.test.ts`.      |
| PIN collision and uniqueness test (simulate 1000 PINs)                              | Jarir, Nithin | Partly done. `server/api/rooms/gamepin.post.ts` retries until the PIN is unused. The 1000-PIN test was not written. |
| Back-to-back class reset: starting Game B retires Game A's PIN                      | Jarir, Nithin | Not done. There is no End Game action, so a PIN stays valid until the server restarts.                              |
| Check that the PIN on the teacher lobby screen is readable from 10 feet             | Nithin, Teena | Not recorded.                                                                                                       |
