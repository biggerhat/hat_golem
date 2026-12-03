# Hat Golem

A Discord bot that looks up [Malifaux](https://www.wyrd-games.net/) rules and miniature info from the
[BiggerHat.net](https://biggerhat.net) API. It answers slash commands, and also `@mention` commands (and an
optional `!` prefix) in chat.

```
/mini Coryphee            @Hat Gamin mini Coryphee            !mini Coryphee
```

## Commands

| Command | Aliases | What it does |
|---|---|---|
| `ability`, `action`, `trigger` | | Search an ability, action or trigger |
| `lore` | | Find the novellas, articles and broadcasts a piece of lore appears in, with linked characters |
| `crewbuild` | `build` | Show a public crew build from the BiggerHat crew builder, by share code or name |
| `mini` | `bmini` | Search for a character |
| `miniature` | | Search for a specific miniature / sculpt |
| `upgrade`, `crew` | `bupgrade`, `bcrew` | Search a character upgrade or crew upgrade |
| `keyword` | `bkeyword` | Look up a keyword and its characters |
| `spoiler` | `bspoiler` | Look up cards that are revealed but not released yet. Every other command shows released content only; this one asks the API for spoilers and hides the answer behind Discord spoiler tags. Optional `type` (character, upgrade, keyword, action, ability, trigger, marker, token); with none it looks in characters, upgrades and keywords (three requests) |
| `faction`, `scheme`, `strategy` | `bscheme`, `bstrategy` | Faction info, schemes and strategies |
| `marker`, `token`, `terrain` | `bmarker`, `btoken` | Marker sizes and traits, token info, terrain traits |
| `blueprint`, `package` | `box` | Sculpts/blueprints and products/boxes |
| `channel`, `transmission` | | Media channels, videos, podcasts and articles |
| `help`, `ping`, `botstats` | `beta` | Command list, latency, server count |

Results with several matches are paginated. Each user has a short cooldown (3 s) between commands, and API responses are
cached in memory for 5 minutes.

### Rate limits

The BiggerHat API allows 30 requests a minute per IP, shared by everyone using the bot. Autocomplete is therefore answered from a
locally cached list of names (no API call per keystroke), identical concurrent lookups share one request, and a `429` pauses all
API calls until `Retry-After` passes, with a clear message to the user. Details and the endpoint list are in
[docs/api-coverage.md](docs/api-coverage.md).

The bot never pings anyone: replies use `allowedMentions: { parse: [] }`, and search terms echoed back are escaped.

## Requirements

- Node.js 22 or newer
- A Discord application and bot token ([Discord developer portal](https://discord.com/developers/applications))

## Setup

```bash
git clone https://github.com/biggerhat/hat_golem.git
cd hat_golem
npm ci
cp .env.example .env      # then fill in the values below
npm run deploy            # register the slash commands with Discord (run again when commands change)
npm start
```

For production, see [Deploying on Laravel Forge](#deploying-on-laravel-forge) below. [pm2](https://pm2.keymetrics.io/) also works: `npm run pm2:start`, `pm2:restart`, `pm2:logs`.

### Configuration

Set these in `.env` (never commit it; `.env.example` lists the names only).

| Variable | Required | Purpose |
|---|---|---|
| `DISCORD_TOKEN` | yes | Bot token |
| `DISCORD_CLIENT_ID` | for `npm run deploy` | Application (client) ID |
| `MESSAGE_CONTENT_INTENT` | no | `true` enables the `!` prefix. It needs Discord's privileged Message Content intent. Without it, `@mention` and slash commands still work |
| `COMMAND_PREFIX` | no | Prefix for message commands (default `!`) |
| `API_BASE_URL` | no | BiggerHat API base URL (default `https://biggerhat.net`) |
| `BOT_TELEMETRY_TOKEN` | no | Shared secret for sending usage heartbeats to a BiggerHat instance. Telemetry is off when unset |
| `DISCORD_GUILD_ID` | no | Register slash commands to this one server (they appear instantly) instead of globally (which can take a while). Leave it unset in production |
| `SUPERVISOR_PROGRAM` | server only | The Forge process name (`daemon-<id>`) that `npm run update` restarts |

## Deploying on Laravel Forge

The bot only makes outbound connections, so it needs no domain, port or SSL, and it keeps no state, so there is nothing to back up: everything on the server comes from git, never from FTP. Use a background process (Forge runs it under Supervisor), not pm2: one process manager per machine.

1. On the server, check `node -v` (22 or newer), then clone the repo to `/home/forge/hat_golem` (or create a git site pointed at it with zero-downtime deployments **off**). The repository is public, so no deploy key is needed.
2. Create `/home/forge/hat_golem/.env` from `.env.example` with at least `DISCORD_TOKEN` and `DISCORD_CLIENT_ID`.
3. Run once by hand: `npm ci --omit=dev && npm run deploy`.
4. **Processes tab > Add background process** (on the server or the site): name `hat_golem`, command `node index.js`, working directory `/home/forge/hat_golem`, user `forge`, 1 process. Forge still names the Supervisor program `daemon-<id>`; note the id.
5. **Tell the script which process to restart:** add `SUPERVISOR_PROGRAM=daemon-<id>` to `.env` (`sudo supervisorctl status` lists the id).
6. **Updating:** from `/home/forge/hat_golem` run `npm run update`. It pulls `main`, installs, checks that every command loads, re-registers the slash commands, restarts the process and shows the last log lines. It stops at the first error, so a failed step never restarts the bot onto half-updated code. For a shortcut, add `alias hatgolem-update='cd /home/forge/hat_golem && npm run update'` to `~/.bashrc`. To deploy from Forge's **Deploy Now** button instead, paste `deploy/forge.sh` into the site's deploy script.
7. When you move from another host (for example an old FTP-managed copy), stop the old bot first: two instances on the same token answer every command twice.

## Development

```bash
npm run lint
npm test        # Node's built-in test runner; no network needed (fetch is mocked)
```

Add a command by creating `commands/<name>.js` that exports `{ name, aliases, description, slash, execute(search, options, client) }`;
it is loaded automatically. Set `noQuery: true` if it takes no search term, `ephemeral: true` for private replies, and
`autocompleteEndpoint` (plus `autocompleteNameField` / `autocompleteParams`) to enable autocomplete. Run `npm run deploy` afterwards to register the slash command. See `CLAUDE.md` for the architecture
notes and code style (tabs, single quotes, Stroustrup braces).

CI (`.github/workflows/ci.yml`) runs lint, the tests (which include a syntax check of the deploy script), and a check that every command module loads.

## Contributing and security

Pull requests and issues are welcome. All changes go through a pull request with a passing CI run and an owner review.
To report a vulnerability, **do not open a public issue**: see [SECURITY.md](SECURITY.md).

## License

[ISC](LICENSE)
