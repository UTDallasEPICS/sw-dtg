# Stronger Twister

Stronger Women: Digital Twister is a web version of Dr. Brooke Jones's game that teaches teenagers about toxic and abusive relationships and how to navigate them. A player spins a spinner, it lands on a color, and the player draws a question card of that color. Flipping the card shows the answer.

A teacher (facilitator) opens a game and shares a 6-digit PIN. Students join with the PIN and a name, then take turns. There are no accounts or logins, and no personal data is saved.

## Users

- **Teacher (facilitator):** Creates the game, picks the decks, can play too, starts the game, skips turns and removes players.
- **Students (teens):** Join with the PIN and a name, spin on their turn and read the card aloud.

## Stack

- **Framework:** [Nuxt 4](https://nuxt.com/) with [Nuxt UI](https://ui.nuxt.com/) (Tailwind CSS)
- **Multiplayer:** [Socket.IO](https://socket.io/) for rooms, player lists and turns
- **Tests:** [Vitest](https://vitest.dev/). See [Testing](#testing).
- **Database:** None. Question decks are JSON files in `shared/decks/`, and games live only in server memory.

## Getting Started

See the [Documentation](#documentation) section for topic guides. Otherwise, follow the setup steps below.

### 1. Clone the repository

```bash
git clone git@github.com:UTDallasEPICS/sw-dtg.git
cd sw-dtg
```

### 2. Install dependencies

This project uses `pnpm`, but you can use `npm` as well.

```bash
pnpm install
```

### 3. Start the development server

```bash
pnpm dev
```

Your application will be available at `http://localhost:3000`.

### 4. Use the app

Open `http://localhost:3000`. Pick **Teacher** to create a session and get a PIN, or **Student** to join one with that PIN.

### 5. Preview a production build (optional)

```bash
pnpm build
pnpm preview            # serves the build at http://localhost:3000
pnpm preview --tunnel   # also prints a public https://….trycloudflare.com link
```

`--tunnel` opens a [Cloudflare quick tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/) to the preview, so phones on another network can join (Socket.IO works through it). It uses `cloudflared` if installed and otherwise downloads it through `untun`. The link changes on every run, can take up to a minute to start working, and is public to anyone who has it. Other `nuxi preview` options such as `--port` still work. See `scripts/preview.mjs`.

## Project Structure

- `app/`: Frontend code (pages, components, assets, composables).
- `server/`: Backend code (API routes, Socket.IO plugin, in-memory game rooms).
- `shared/`: Code used by both: the premade question decks (`shared/decks/`).
- `scripts/`: Helper scripts (`preview.mjs`, behind `pnpm preview`).
- `public/`: Static assets.
- `tests/`: Automated tests (Vitest).
- `docs/`: Topic guides (see [Documentation](#documentation)).

## Documentation

Project records and topic guides (most are in [`docs/`](docs/)):

- [`requirements.md`](requirements.md): Requirements and their status.
- [`docs/adr/`](docs/adr/): Design decisions, such as [ADR-S01: game PIN instead of login](docs/adr/ADR-S01_game-pin-entry.md).
- [`docs/gameplay.md`](docs/gameplay.md): How a game runs from lobby to cards, with the Socket.IO events, the draw rules and links to every page's guide.
- [`docs/pages/`](docs/pages/): How each page of the app works.
- [`docs/design spec.md`](docs/design%20spec.md): The original game design spec (from the Figma storyboard; not everything in it is built).
- [`docs/testing.md`](docs/testing.md): Vitest testing guide (from-zero, for beginners).
- [`docs/mcp.md`](docs/mcp.md): Recommended MCP servers for AI coding assistants.

## Migration Scripts

- **N/A**

## Requirements

The Project Brief's requirements are all met. See [`requirements.md`](requirements.md) for the full list and evidence.

- **R-01:** A spinner with at least two categories (it has four colors).
- **R-02:** Each spin gives a card with a question and its answer.
- **R-03:** A homepage that supports the teacher and the student.
- **R-04:** At least two card categories that match the spinner.
- **R-05:** At least one student can play.

## Known Limitations

- **No End Game button.** The teacher can leave, but a game's PIN keeps working until the server restarts, so former players could rejoin an old game.
- **Games are not saved.** Games live in server memory, so a restart ends every game, and rooms are not shared between server instances.
- **No instructions on the card page** yet.
- **Not yet hosted.** The `stage` and `prod` branches have not been updated with the current `dev` code.

See [`requirements.md`](requirements.md) for the backlog and [`docs/gameplay.md`](docs/gameplay.md#limitations) for technical details.

## Testing

The project has a small **Vitest** suite: component tests for the pages (`tests/nuxt/`) and a
server test that runs a game room through Socket.IO with a mock (`tests/server/`).

```bash
pnpm test        # run all tests once
pnpm test:watch  # re-run tests as you edit (Ctrl+C to stop)
```

The baseline is intentionally self-contained: it needs **no `.env` file, no database, no real
email, no browser installation, no dev server, and no customer data**. Clone, `pnpm install`,
and `pnpm test` works immediately.

New to testing? The [**Testing guide**](docs/testing.md) walks a complete beginner through
running, reading, writing, reviewing, and troubleshooting tests, and it explains the expectation
that merge requests include a meaningful test for changed behavior.

CI runs `pnpm test` automatically on every pull request and on pushes to `dev`/`stage`/`prod`
(see `.github/workflows/test.yml`), so a broken or missing test is visible before it merges.

There are no browser (end-to-end) tests yet.

## Deployment (GitHub Actions)

Pushing to `stage` or `prod` builds the Docker image and deploys it to AWS ECS through GitHub Actions. It has not been deployed yet. Before it can run, the host needs to add these settings to the repository:

1. **ACTIONS_ROLE_ARN (Secret)**:

   ```yaml
   arn:aws:iam::YOUR-AWS-ACCOUNT-ID:role/YOUR-ROLE-NAME
   ```

2. **REPOSITORY (Variable)**:

   ```yaml
   your-repository-name
   ```

Optionally, you may update the AWS region.

3. **AWS Region** (the `aws-region` in `.github/workflows/deploy.yml`):
   ```yaml
   aws-region: your-aws-region
   ```

### Required AWS Setup

Before the GitHub Actions will work, you need:

1. **AWS ECR Repository**: Create a repository in Amazon ECR
2. **IAM Role**: Create a role with GitHub Actions OIDC provider and ECR permissions
3. **GitHub Secrets**: Ensure your repository has the necessary AWS permissions

## License

MIT
