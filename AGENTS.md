# Working on this project

This is a flint project. flint is a small self-hosted version of Cloudflare Workers,
D1 (SQLite) and R2. Its config and CLI follow Cloudflare's `cf` CLI: `flint.config.ts`
looks like `cloudflare.config.ts`. Supported: workers (fetch handlers and static files),
D1 and R2 bindings, text/json/secret settings, and routes. Not supported: KV, Queues,
Durable Objects, cron triggers, service bindings (see the docs).

Docs: run `flint docs search <words>`, or open /docs on the flint server.
Find a command: `flint cli search "what you want to do"`.

## Everyday commands

- `flint dev`: run it locally at http://localhost:8787
- `flint deploy --message "what changed"`: put a new version on the server
- `flint observability tail --worker playwithfood`: watch the logs
- `flint d1 query <database> --sql "SELECT ..."`: look at the data

## Rules

- Put pages, styles and images in `public/`. flint serves them as static files.
  Use the worker (`src/worker.js`) only for things that need code.
- Change the database only through new files in `migrations/` (`flint d1 migrations
  create <message>`). `flint deploy` applies them. Only add things (tables, columns).
  Never rename or remove anything without asking the user first. If a database is
  restored to before a migration, fix or delete that migration's file before deploying.
- Never put passwords or API keys in code or in `flint.config.ts`. Use
  `bindings.secret()` and `flint workers secrets update`.
- Ask the user before deleting anything, even though most deletes can be undone.
  Never pass `--force` or `--permanent` without the user's say-so: those are the
  things that can't be undone.
- After every deploy, open the worker's address and check the logs for errors
  before saying it's done.
- When a command fails, read the error's `hint` and follow it.
- Tell the user the address when something new goes up.
