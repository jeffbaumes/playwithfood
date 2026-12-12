# Play With Food

A cozy pixel-art food tracker, live at https://food.io27.com, hosted on flint (self-hosted Workers and D1).

- `public/` — the app: `index.html` (shell and styles), `sprites.js` (pixel art, the food catalog, meal drawing), `app.js` (screens and API calls)
- `src/worker.js` — the API, a Workers-style fetch handler run by flint: sign-in, days, saved meals, custom foods, follows, cheers
- `src/mcp.js` — the MCP server at `/mcp`, so AI apps can read and change meals
- `src/oauth.js` — OAuth 2.1 for the MCP server (dynamic client registration, PKCE, refresh tokens)
- `src/catalogdb.js` — catalog changes stored in D1 (foods and pixel art), their validation, and PNG previews
- `public/manifest.json`, `public/sw-src.js` and the icons — the installable app (PWA); see below
- `src/lib.js` — helpers shared by the API, OAuth and MCP
- `src/catalog.js` — generated from `public/sprites.js` by `scripts/gen-catalog.mjs`; don't edit it by hand
- `migrations/` — D1 schema
- `concept/` — the original clickable concept

## Connect an AI app (MCP)

Add `https://food.io27.com/mcp` as a remote MCP server (a custom connector in Claude, or
`claude mcp add --transport http playwithfood https://food.io27.com/mcp` in Claude Code).
The app opens a Play With Food sign-in page, you allow it, and it can then log, plan and check off meals.

Sleep and exercise are tracked too. A day's data can carry `sleep: {h, bed, wake}` and `move: {walk, other, what, lift}`
(see `src/lib.js`). MCP tools: `log_sleep`, `log_exercise`, `get_streaks`, `set_goals`; `get_days` shows both.
There are four streaks (food, sleep, exercise, and everything, which needs all three on the same day).
The sleep goal is a bedtime and a wake-up time (default 11 pm and 7 am, so 8 hours). A night counts when you were in bed
by the goal bedtime and slept the goal length, each with 30 minutes of slack; entries with hours only are judged on hours.
The exercise goal defaults to 30 minutes (a strength workout also counts).

Changing a goal never rewrites the past. Each change to the bedtime, wake-up time or exercise goal is recorded in `goals.hist`
(`{from, bed, wake, move}`, oldest first, the first entry being the goal before the first change). A day is judged by the entry in force on
its date (`goalsAt` in `src/lib.js`, mirrored in `public/app.js`), and a change counts from the local date it was made.
The app sends that date as `goalsFrom`; the MCP `set_goals` takes an optional `today`.

Rest days are per streak (`rest`, `restSleep` and `restMove` on a day; `tokens`, `tokensSleep` and `tokensMove` in the user's state).
Food earns one by planning a day ahead; sleep and exercise earn one at every 14-day streak. Each pool holds up to 2.
A missed day spends one from that streak's pool, if the streak was going. Everything skips a day only when every part is done or covered.

## Changing foods and pixel art without a redeploy

Admins (`users.is_admin = 1`) can change the shared catalog live. Changes are stored in D1 on top of the built-in
catalog in `public/sprites.js`, and the app merges them in when it starts or comes back into view.

There are two kinds of foods:

| | Shared catalog | Your own foods |
|---|---|---|
| Who sees it | everyone picks from it | only you (followers see it in your meals) |
| Who can change it | admins | you |
| Ids | `chicken_wings` | `c_12` |
| MCP tools | `admin_save_catalog_food`, `admin_delete_catalog_food`, `admin_draw_sprite`, `admin_get_sprite`, `admin_list_sprites`, `admin_reset_sprite` | `create_my_food`, `list_my_foods`, `update_my_food`, `delete_my_food` |
| HTTP | `/api/catalog/...` (below) | `GET/POST /api/foods`, `PUT/DELETE /api/foods/:id` |

`get_profile` (MCP) and `GET /api/me` say whether you're an admin. Admin tools only appear for admins and reply with a picture of the sprite.
- Over HTTP, signed in: `PUT /api/catalog/sprites/:name` `{grid}`, `PUT /api/catalog/foods/:id` (only the fields you send change),
  `DELETE /api/catalog/foods/:id?mode=delete|reset`, `DELETE /api/catalog/sprites/:name`, `GET /api/catalog/preview/:sprite.png`.
- `GET /api/catalog` (public) returns the current changes.

To make someone an admin:

```sh
flint d1 query playwithfood --sql "UPDATE users SET is_admin = 1 WHERE handle = '...'"
```

## Install it as an app (PWA)

On Android, Chrome offers to install it (or use the Install button on the Me tab); on iPhone, open it in Safari, tap Share, then Add to Home Screen.
It runs full screen, and falls back to the last copy it loaded when offline (the app itself still needs a connection to save and load days).

Installed apps update themselves. `/sw.js` is served by the Worker (`serviceWorker()` in `src/worker.js`), not from `public/`: it is
`public/sw-src.js` with a hash of the app's files in front. Any deploy that changes the app gives browsers a new `/sw.js`; they install it
at once and the open page reloads itself when nothing is unsaved. There is no build step to remember. Edit `sw-src.js`, never a `sw.js`.
The service worker is network-first and never touches `/api`, `/mcp` or `/oauth`.

## Deploy

```sh
npm run deploy   # regenerates src/catalog.js, then flint deploy (which also applies new migrations)
```

Configuration lives in `flint.config.ts` (worker, D1 binding, food.io27.com). The worker also answers at https://playwithfood.flintapp.anb.codes.
