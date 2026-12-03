# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Hat Gamin (repo: hat_golem) is a Discord bot that queries the BiggerHat.net v1 API (`/api/v1/`) to retrieve Malifaux tabletop game information. Supports both `!` prefix commands and Discord slash commands.

## Commands

- `npm install` — install dependencies
- `npm start` — run the bot directly
- `npm run deploy` — register slash commands with Discord (set `DISCORD_GUILD_ID` to register to one server instantly)
- `npm run update` — on the Forge server only: pull `main`, install, check commands load, register slash commands, restart the Supervisor process (`deploy/forge.sh`)
- `npm run pm2:start` — start with pm2
- `npm run pm2:restart` — restart after changes
- `npm run pm2:logs` — view logs
- `npm run lint` — lint all files

- `npm test` — run the unit tests (`node --test`, no network).

## Architecture

- `index.js` — entry point. Loads commands from `commands/`, sets up both text (`MessageCreate`: `@Hat Gamin <command> <name>`, plus the `!` prefix only when `MESSAGE_CONTENT_INTENT=true`) and slash (`InteractionCreate`) handlers, manages per-user cooldowns.
- `commands/*.js` — one file per command. Each exports `{ name, aliases, description, slash, execute(search, options, client) }`. The `execute` function returns an `EmbedBuilder` or `null` (no results).
- `lib/api.js` — shared API client: in-memory cache (5min TTL), shared in-flight requests, 8s timeout, one retry for network errors and 5xx only, and `429` handling (no retry; blocks calls until `Retry-After` passes). Throws `ApiError` (`status`, `retryAfter`). The API allows only 30 requests/minute per IP for the whole bot, so never add per-keystroke or looping calls. Exports `apiSearch`, `apiFetch`, `apiDetail`, `apiPage`, `pageUrl`, `multiResultEmbed`, `findExactMatch`.
  **List endpoints omit nested data** (a keyword's characters, an action's triggers, a trigger's actions, a package's characters and store links, a blueprint's characters, a marker's terrains), so a command that shows it calls `apiDetail(endpoint, item)` once it has a single result (one extra cached request; it falls back to the list item on failure). `blueprints/{id}` uses the id, not the slug, so pass `'id'` as the key there.
- `lib/autocomplete.js` — autocomplete from a per-endpoint name list downloaded once (100 per page, 30min TTL, one download at a time) and filtered locally; falls back to one quick API search while the list is loading.
- `lib/telemetry.js` — in-memory counters (commands, errors, API calls/latency, cache hits) sent to `POST {API_BASE_URL}/api/bot/heartbeat` every 60s with `BOT_TELEMETRY_TOKEN`. Unsent counters are carried into the next heartbeat. Shown on the BiggerHat admin Bot Monitor page; disabled when the token is unset.
- `lib/text.js` — `escapeText` (escape Markdown in text other players wrote, such as crew build names: Discord's own `escapeMarkdown` leaves `[` and `]`) and `label` (`ten_thunders` -> `Ten Thunders`).
- `lib/constants.js` — base URLs, embed colors, cache/cooldown settings.
- `tests/` — `node:test` unit tests with a mocked `fetch` (`tests/helpers.js`).
- `docs/api-coverage.md` — which API endpoints the bot uses and which it doesn't. Update it when you add a command or the API gains an endpoint.
- `deploy-commands.js` — registers slash commands with Discord's API; exits non-zero on failure so `npm run update` stops before restarting.
- `deploy/forge.sh` — the server update script behind `npm run update`. The bot is stateless (no database), so it takes no backup. Keep its steps in order: a failing step must stop the restart.

All API calls go through `apiSearch()` which hits `https://biggerhat.net/api/v1/{endpoint}?search=...`. The BiggerHat API source lives in the `biggerhat_v3` repository.

### Adding a new command

Create `commands/{name}.js` following the pattern of existing commands (`noQuery: true` if it takes no argument). It will be auto-loaded by `index.js`. Add it to `commands/help.js` and `README.md`, add a test, then run `npm run deploy` to register the slash command with Discord.

## Configuration

Environment variables via `.env` (see `.env.example`):
- `DISCORD_TOKEN` — bot token (required)
- `DISCORD_CLIENT_ID` — application client ID (required for slash command deployment)
- `MESSAGE_CONTENT_INTENT` — set to `true` to enable `!` prefix commands (requires the privileged Message Content intent, which Discord rarely grants to bots with slash commands). Without it, text commands still work by @mentioning the bot
- `COMMAND_PREFIX` — prefix for message commands (default: `!`)
- `BOT_TELEMETRY_TOKEN` — shared secret for heartbeats; must equal `BOT_TELEMETRY_TOKEN` in the BiggerHat v3 `.env` (optional)
- `API_BASE_URL` — BiggerHat base URL (default: `https://biggerhat.net`)
- `DISCORD_GUILD_ID` — register slash commands to one server instead of globally (optional, development)
- `SUPERVISOR_PROGRAM` — Forge process name (`daemon-<id>`) for `npm run update` (server only)

`.env` is in `.gitignore`; never commit secrets.

## Style

- Tabs for indentation
- Single quotes
- Stroustrup brace style
- Trailing commas in multiline
- See `eslint.config.js` for full ruleset
