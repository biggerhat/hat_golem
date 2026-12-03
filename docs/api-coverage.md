# BiggerHat API coverage

Which `/api/v1` endpoints the bot uses, and which it does not. The API reference is `api.json` (OpenAPI) in the
[`biggerhat_v3`](https://github.com/biggerhat/biggerhat_v3) repository; the bot-side notes are in
[`docs/discord-bot.md`](https://github.com/biggerhat/biggerhat_v3/blob/main/docs/discord-bot.md) there. Keep both in step.

## Rate limit

The API allows **30 requests per minute per IP**, and every Discord user shares the bot's IP. The bot therefore:

- caches responses for 5 minutes and shares one request between identical concurrent lookups;
- answers autocomplete from a name list per endpoint (downloaded once, 100 names per request, refreshed every 30 minutes), so typing
  costs no API calls. The first autocomplete after a restart, before the list has loaded, falls back to one quick search;
- never retries a `429`: it stops calling the API until `Retry-After` passes and tells the user how long to wait;
- retries only network errors and `5xx` (once), and gives up on any request after 8 seconds.

Requests carry `User-Agent: hat-golem/<version>` so they can be told apart in the server logs.

## Detail records

List endpoints leave out nested data. After a search returns exactly one result, `keyword`, `action`, `trigger`, `package`, `blueprint`, `marker` and `terrain` fetch `GET <endpoint>/{slug}` (`blueprints/{id}`) for the nested part (characters, triggers, store links, terrains...). It is one extra request, cached for 5 minutes, and a failed lookup falls back to the list result. Multi-result pickers never spend one. Count this when thinking about the rate limit.

## Endpoints used

| Command | Endpoint |
|---|---|
| `mini` | `characters` |
| `miniature` | `miniatures` |
| `keyword` | `keywords` |
| `spoiler` | `characters`, `upgrades`, `keywords` (or the one named by `type`), each with `include=spoiler`; only items whose `release_status` is `spoiler` are shown. The API leaves spoilers out unless `include=spoiler` is passed, and never returns beta content |
| `upgrade`, `crew` | `upgrades` (`crew` filters `domain=crew`) |
| `action` | `actions` |
| `ability` | `abilities` |
| `trigger` | `triggers` |
| `scheme` | `schemes` |
| `strategy` | `strategies` |
| `marker` | `markers` |
| `token` | `tokens` |
| `terrain` | `terrains` |
| `faction` | `factions/{faction}` |
| `package` | `packages` |
| `blueprint` | `blueprints` |
| `channel` | `channels` |
| `transmission` | `transmissions` |
| `lore` | `lore` |
| `crewbuild` | `crews`, `crews/{shareCode}` |

The bot also sends usage heartbeats to `POST /api/bot/heartbeat` (see the README for `BOT_TELEMETRY_TOKEN`).

## Not used yet

| Endpoint | Notes |
|---|---|
| `characteristics` | Only `name` and `slug`, no description, so not worth a command on its own. Could add a characteristic filter to `mini`. |
| `lore-media` | Sources (novellas, rulebooks, broadcasts) with a link. A `/source` command could list the lore in one. |
| `games`, `games/{uuid}` | Recent completed games with players, strategy and winner. Possible `/games <faction>`; low priority. |
| `tos/*` | The Other Side companion game: allegiances, allegiance cards, units, assets, stratagems, special unit rules, abilities, actions, triggers, plus public `companies` and `garrisons` by share code. This is a whole second game and fits one `/tos <kind> <name>` command with a sub-command per kind. It is the largest gap. |

When a new endpoint appears in `api.json`, add it here whether or not a command is built for it.
