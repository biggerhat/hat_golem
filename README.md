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
| `mini` | `bmini` | Search for a character |
| `miniature` | | Search for a specific miniature / sculpt |
| `upgrade`, `crew` | `bupgrade`, `bcrew` | Search a character upgrade or crew upgrade |
| `keyword` | `bkeyword` | Look up a keyword and its characters |
| `faction`, `scheme`, `strategy` | `bscheme`, `bstrategy` | Faction info, schemes and strategies |
| `marker`, `token`, `terrain` | `bmarker`, `btoken` | Marker sizes and traits, token info, terrain traits |
| `blueprint`, `package` | `box` | Sculpts/blueprints and products/boxes |
| `channel`, `transmission` | | Media channels, videos, podcasts and articles |
| `help`, `ping`, `botstats` | `beta` | Command list, latency, server count |

Results with several matches are paginated. Each user has a short cooldown (3 s) between commands, and API responses are
cached in memory for 5 minutes.

## Requirements

- Node.js 20 or newer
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

For production, [pm2](https://pm2.keymetrics.io/) is supported: `npm run pm2:start`, `pm2:restart`, `pm2:logs`.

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

## Development

```bash
npm run lint
```

Add a command by creating `commands/<name>.js` that exports `{ name, aliases, description, slash, execute(search, options, client) }`;
it is loaded automatically. Run `npm run deploy` afterwards to register the slash command. See `CLAUDE.md` for the architecture
notes and code style (tabs, single quotes, Stroustrup braces).

CI (`.github/workflows/ci.yml`) runs lint and checks that every command module loads. There is no test suite yet.

## Contributing and security

Pull requests and issues are welcome. All changes go through a pull request with a passing CI run and an owner review.
To report a vulnerability, **do not open a public issue**: see [SECURITY.md](SECURITY.md).

## License

[ISC](LICENSE)
