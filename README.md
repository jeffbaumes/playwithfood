# Play With Food

A cozy pixel-art food tracker, live at https://food.io27.com, hosted on flint (self-hosted Workers and D1).

- `public/` — the app: `index.html` (shell and styles), `sprites.js` (pixel art, the food catalog, meal drawing), `app.js` (screens and API calls)
- `src/worker.js` — the API, a Workers-style fetch handler run by flint: sign-in, days, saved meals, custom foods, follows, cheers
- `src/mcp.js` — the MCP server at `/mcp`, so AI apps can read and change meals
- `src/oauth.js` — OAuth 2.1 for the MCP server (dynamic client registration, PKCE, refresh tokens)
- `src/catalogdb.js` — catalog changes stored in D1 (foods and pixel art), their validation, and PNG previews
- `src/lib.js` — helpers shared by the API, OAuth and MCP
- `src/catalog.js` — generated from `public/sprites.js` by `scripts/gen-catalog.mjs`; don't edit it by hand
- `migrations/` — D1 schema
- `concept/` — the original clickable concept

## Connect an AI app (MCP)

Add `https://food.io27.com/mcp` as a remote MCP server (a custom connector in Claude, or
`claude mcp add --transport http playwithfood https://food.io27.com/mcp` in Claude Code).
The app opens a Play With Food sign-in page, you allow it, and it can then log, plan and check off meals.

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

## Deploy

```sh
npm run deploy   # regenerates src/catalog.js, then flint deploy (which also applies new migrations)
```

Configuration lives in `flint.config.ts` (worker, D1 binding, food.io27.com). The worker also answers at https://playwithfood.flintapp.anb.codes.
