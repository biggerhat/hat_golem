# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Hat Gamin is a Discord bot that queries the BiggerHat.net v1 API (`/api/v1/`) to retrieve Malifaux tabletop game information. Supports both `!` prefix commands and Discord slash commands.

## Commands

- `npm install` — install dependencies
- `npm start` — run the bot directly
- `npm run deploy` — register slash commands with Discord
- `npm run pm2:start` — start with pm2
- `npm run pm2:restart` — restart after changes
- `npm run pm2:logs` — view logs
- `npm run lint` — lint all files

There are no tests configured.

## Architecture

- `index.js` — entry point. Loads commands from `commands/`, sets up both text (`MessageCreate`: `@Hat Gamin <command> <name>`, plus the `!` prefix only when `MESSAGE_CONTENT_INTENT=true`) and slash (`InteractionCreate`) handlers, manages per-user cooldowns.
- `commands/*.js` — one file per command. Each exports `{ name, aliases, description, slash, execute(search, options, client) }`. The `execute` function returns an `EmbedBuilder` or `null` (no results).
- `lib/api.js` — shared API client with in-memory cache (5min TTL) and single retry on failure. Exports `apiSearch`, `apiFetch`, `pageUrl`, `multiResultEmbed`.
- `lib/telemetry.js` — in-memory counters (commands, errors, API calls/latency, cache hits) sent to `POST {API_BASE_URL}/api/bot/heartbeat` every 60s with `BOT_TELEMETRY_TOKEN`. Unsent counters are carried into the next heartbeat. Shown on the BiggerHat admin Bot Monitor page; disabled when the token is unset.
- `lib/constants.js` — base URLs, embed colors, cache/cooldown settings.
- `deploy-commands.js` — one-time script to register slash commands with Discord's API.
- `index.old.js` — preserved copy of the original single-file bot for fallback.

All API calls go through `apiSearch()` which hits `https://biggerhat.net/api/v1/{endpoint}?search=...`. The BiggerHat v3 API source is at `../biggerhat-v3`.

### Adding a new command

Create `commands/{name}.js` following the pattern of existing commands. It will be auto-loaded by `index.js`. Run `npm run deploy` afterward to register the slash command with Discord.

## Configuration

Environment variables via `.env` (see `.env.example`):
- `DISCORD_TOKEN` — bot token (required)
- `DISCORD_CLIENT_ID` — application client ID (required for slash command deployment)
- `MESSAGE_CONTENT_INTENT` — set to `true` to enable `!` prefix commands (requires the privileged Message Content intent, which Discord rarely grants to bots with slash commands). Without it, text commands still work by @mentioning the bot
- `COMMAND_PREFIX` — prefix for message commands (default: `!`)
- `BOT_TELEMETRY_TOKEN` — shared secret for heartbeats; must equal `BOT_TELEMETRY_TOKEN` in the BiggerHat v3 `.env` (optional)
- `API_BASE_URL` — BiggerHat base URL (default: `https://biggerhat.net`)

Legacy `config.json` is no longer used. Both `config.json` and `.env` are in `.gitignore`.

## Style

- Tabs for indentation
- Single quotes
- Stroustrup brace style
- Trailing commas in multiline
- See `eslint.config.js` for full ruleset
