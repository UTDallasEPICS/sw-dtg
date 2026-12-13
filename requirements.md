# Requirements

The first rows (REQ-F-01 to 07, REQ-NF-01 to 07) came with the project template; the rest are
Stronger Twister's own requirements. Section 2 maps the Project Brief's requirements (R-01 to R-05,
C01) to the rows that cover them. Design decisions are in [`docs/adr/`](docs/adr/).

## 1. Requirement Matrix

Use the matrix below to track requirements throughout the project lifecycle.

- **Category:** Functional (REQ-F), Non-Functional (REQ-NF)
- **Status:** Backlog, In-progress, Verified, Deferred, Deprecated
- **Mapping:** baseline requirements map to the source that implements them; project
  requirements you add should map to a GitHub issue.

| ID        | Description                                                                                       | Status     | Target Semester | Mapping (source / issue)                                              |
| --------- | ------------------------------------------------------------------------------------------------- | ---------- | --------------- | --------------------------------------------------------------------- |
| REQ-F-01  | Passwordless sign-in via email OTP (Better Auth + Nodemailer); OTP emailed to an existing user    | Deprecated | 2026F           | `server/utils/auth.ts`, `app/pages/auth.vue`                          |
| REQ-F-02  | Server API gateway rejects unauthenticated requests to non-public routes with HTTP 401            | Deprecated | 2026F           | `server/middleware/auth.ts`                                           |
| REQ-F-03  | Client route guard redirects signed-out users to `/auth` and signed-in users away from `/auth`    | Deprecated | 2026F           | `app/middleware/auth.global.ts`                                       |
| REQ-F-04  | Authenticated user can upload a profile image, stored per-user under the configured storage path  | Deprecated | 2026F           | `server/api/users/upload.post.ts`                                     |
| REQ-F-05  | Profile image is served with its `Content-Type` detected from file contents (magic bytes)         | Deprecated | 2026F           | `server/api/users/[id]/profile.get.ts`                                |
| REQ-F-06  | User-list endpoint returns only non-sensitive fields and never leaks image storage paths          | Deprecated | 2026F           | `server/api/users/index.get.ts`                                       |
| REQ-F-07  | Unauthenticated `/api/health` endpoint returns HTTP 200 for load-balancer probes                  | Verified   | 2026F           | `server/api/health.ts`                                                |
| REQ-NF-01 | Persistence is type-safe: Drizzle ORM schema and migrations (currently no tables)                 | Deprecated | 2026F           | `server/db/schema.ts`                                                 |
| REQ-NF-02 | CI runs lint, type-check, and the Vitest suite on every PR and on `dev`/`stage`/`prod` pushes     | Verified   | 2026F           | `.github/workflows/test.yml`                                          |
| REQ-NF-03 | Deploy pipeline order is build → migrate → push → deploy, so a failed migration never ships       | Verified   | 2026F           | `.github/workflows/deploy.yml`                                        |
| REQ-NF-04 | `stage`/`prod` auto-deploy to AWS ECS via GitHub OIDC — no static AWS keys stored                 | Verified   | 2026F           | `.github/workflows/{stage,prod}.yml`                                  |
| REQ-NF-05 | App ships as a container image with the toolchain to compile native modules in the builder        | Deprecated | 2026F           | `Dockerfile`                                                          |
| REQ-NF-06 | Test baseline runs with no `.env`, database, email, or browser (`pnpm test` works on clone)       | Verified   | 2026F           | `vitest.config.ts`, `tests/`                                          |
| REQ-NF-07 | Dependency versions are locked (`pnpm-lock.yaml`, `--frozen-lockfile`) for reproducible builds    | Verified   | 2026F           | `pnpm-lock.yaml`                                                      |
| REQ-F-08  | Homepage sends users to the Teacher or Student flow, with no login (R-03)                         | Verified   | 2026F           | #17, `app/pages/homepage.vue`                                         |
| REQ-F-09  | Teacher setup creates a room with a unique 6-digit Game PIN                                       | Verified   | 2026F           | `app/pages/admin/setup.vue`, `server/api/rooms/gamepin.post.ts`       |
| REQ-F-10  | Teacher chooses one or more premade decks before starting                                         | Verified   | 2026F           | #36, `server/api/rooms/[pin]/decks.put.ts`                            |
| REQ-F-11  | Teacher can play too, and then takes the first turn                                               | Verified   | 2026F           | `server/api/rooms/[pin]/decks.put.ts`                                 |
| REQ-F-12  | Students join with the PIN and a name; duplicate names are rejected; joining mid-game works       | Verified   | 2026F           | `app/pages/player/join.vue`, `server/api/rooms/[pin]/players.post.ts` |
| REQ-F-13  | Lobbies show the live player list; only the host can start the game                               | Verified   | 2026F           | `app/pages/lobby/`, `server/plugins/socket.io.ts`                     |
| REQ-F-14  | Spinner with four color categories; the server picks the color, never three times in a row (R-01) | Verified   | 2026F           | #20, `server/utils/draw.ts`                                           |
| REQ-F-15  | Each spin gives a card with a question, and its answer when flipped (R-02)                        | Verified   | 2026F           | `app/pages/Cards/index.vue`                                           |
| REQ-F-16  | Every spinner color has cards, kept in JSON decks (R-04)                                          | Verified   | 2026F           | #24, #25, #37, `shared/decks/`                                        |
| REQ-F-17  | No card repeats until every card of that color has been drawn                                     | Verified   | 2026F           | #21, `server/utils/draw.ts`                                           |
| REQ-F-18  | Turns rotate through the players; only the active player can spin and end the turn                | Verified   | 2026F           | `server/plugins/socket.io.ts`                                         |
| REQ-F-19  | Host can skip the active player's turn                                                            | Verified   | 2026F           | #22, `server/plugins/socket.io.ts`                                    |
| REQ-F-20  | Host can remove a student, in the lobby or mid-game                                               | Verified   | 2026F           | #29, `server/plugins/socket.io.ts`                                    |
| REQ-F-21  | Reloading the game or card page restores the turn, spin and card                                  | Verified   | 2026F           | `server/plugins/socket.io.ts` (`GET_GAME_STATE`)                      |
| REQ-F-22  | Teacher can end the game                                                                          | Backlog    | 2026F           | #27                                                                   |
| REQ-F-23  | Card page shows instructions                                                                      | Backlog    | 2026F           | #28                                                                   |
| REQ-F-24  | Game modes (one card per student, or show the card to everyone)                                   | Backlog    | 2026F           | #30                                                                   |
| REQ-NF-08 | Game and card pages fit one screen without scrolling, from small phones to laptops                | Verified   | 2026F           | #14, #42                                                              |
| REQ-NF-09 | `pnpm preview --tunnel` serves a production build over a public HTTPS link for testing on phones  | Verified   | 2026F           | `scripts/preview.mjs`                                                 |

## 2. Project Brief Requirements

These are the requirements from the team's Fall 2026 Project Brief (Section 4). The matrix above
holds the detail; this table shows where each one is covered.

| ID   | Requirement (as written in the brief)                                                 | Status   | Covered by                                                             |
| ---- | ------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| R-01 | The system shall implement a spinner with at least two categories                     | Verified | REQ-F-14 (four colors)                                                 |
| R-02 | The system will provide the user a card with a question and potential answer per spin | Verified | REQ-F-15                                                               |
| R-03 | A homepage that supports the teacher and the student                                  | Verified | REQ-F-08, REQ-F-09, REQ-F-12; login replaced by a game PIN (ADR-S01)   |
| R-04 | At least 2 categories of cards corresponding to the categories on the spinner         | Verified | REQ-F-16 (four colors, two premade decks)                              |
| R-05 | At least one student can play                                                         | Verified | REQ-F-12, REQ-F-18; team playtest and `tests/server/room-flow.test.ts` |
| C01  | The app loads in 1 second (homepage in a second or less)                              | Backlog  | Not measured yet; measure once the app is hosted                       |

## 3. Change Log

Track major changes, additions, or deprecations to the project scope.

| Date       | Requirement ID                | Change Description                                                                                                            | Author      | Approved By |
| ---------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------- |
| 2026-08-23 | REQ-F/NF-\*                   | Established the initial requirements register from the template baseline                                                      | @TusharW4ni | —           |
| 2026-08-23 | REQ-NF-07                     | Pinned `better-auth@1.6.23` and `better-sqlite3@12.11.1` to keep the deploy build and migration Lambda working                | @TusharW4ni | —           |
| 2026-08-23 | REQ-NF-05                     | Added `python3`/`make`/`g++` to the Docker builder so native modules compile                                                  | @TusharW4ni | —           |
| 2026-12-02 | REQ-F-01 to 06                | Removed login, route/API auth gateway and profile-image features; app has no accounts (#16, #17)                              | @NextDev65  | —           |
| 2026-12-03 | REQ-NF-01, 05                 | Removed the unused Drizzle/SQLite layer and the Docker native-module toolchain; deploy skips migration when no ORM is present | @NextDev65  | —           |
| 2026-12-13 | REQ-F-08 to 24, REQ-NF-08, 09 | Added the game's own requirements; REQ-NF-07 now points at the lockfile, since `package.json` uses version ranges             | @NextDev65  | —           |
| 2026-12-13 | R-01 to R-05, C01             | Added the Project Brief requirements (Section 2) and ADR-S01 (`docs/adr/`)                                                    | @NextDev65  | —           |
