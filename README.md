# Stronger Twister (Nuxt + Socket.IO)

A classroom game built on Nuxt 4. A teacher opens a session and shares a PIN; students join with the PIN and take turns. There are no accounts or logins: the homepage sends you to the Teacher or Student flow.

## Features

- **Nuxt 4**: The latest and greatest from the Nuxt team.
- **Socket.IO**: Realtime rooms, rosters and turns between the teacher and students.
- **Nuxt UI v4**: Beautiful, accessible, and customizable UI components built with Tailwind CSS.
- **Vitest**: Component tests for the pages and a server test of the game flow. See [Testing](#testing).

## Stack

- **Framework**: [Nuxt](https://nuxt.com/)
- **UI Framework**: [Nuxt UI](https://ui.nuxt.com/)
- **Realtime**: [Socket.IO](https://socket.io/)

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

Topic guides live in the [`docs/`](docs/) directory:

- [`docs/pages/`](docs/pages/) — How each part of the app works: [Homepage](docs/pages/Homepage/documentation.md), [Teacher setup](<docs/pages/Game%20Settings%20(Teacher)/documentation.md>), [Student join](<docs/pages/Game%20Settings%20(Student)/documentation.md>), and [Gameplay](docs/gameplay.md) (lobbies, turns, cards, Socket.IO events).
- [`docs/design spec.md`](docs/design%20spec.md) — The original game design spec (from the Figma storyboard; not everything in it is built).
- [`docs/testing.md`](docs/testing.md) — Vitest testing guide (from-zero, for beginners).
- [`docs/mcp.md`](docs/mcp.md) — Recommended MCP servers for AI coding assistants.

## Migration Scripts

- **N/A**

## Functional Requirements

- **R-01 : The system shall implement a spinner with at least two categories.**
- **R-02 : The system will provide user a card with a question and potential answer per spin.**
- **R-03 : We are going to have a homepage that supports the teacher and the student.**
- **R-04 : The system shall implement at least 2 categories of cards corresponding to the categories on the spinner.**

## Conceptual Overview

- **Stronger Women: Digital Twister Game project is designed to digitize Dr. Brooke Jone's game designed to teach teenagers about toxic and abusive relationships and how to navigate them. The game has a spinner, where it spins and lands on a certain color, that represents a certain category, and displays a card from that deck.**

## List of User Workflows

- **Students(Young adults)**
- **Teacher(Supervisor)**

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
running, reading, writing, reviewing, and troubleshooting tests — and explains the expectation
that merge requests include a meaningful test for changed behavior.

CI runs `pnpm test` automatically on every pull request and on pushes to `dev`/`stage`/`prod`
(see `.github/workflows/test.yml`), so a broken or missing test is visible before it merges.

> Browser/end-to-end testing (Playwright) is intentionally kept separate from this template.

## GitHub Actions Configuration

**Important**: You must update the GitHub Actions workflow to point to your own repository and AWS configuration.

### Update GitHub Actions

Add the following Secrets and Variables to your repository:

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
