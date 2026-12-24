# DevineJournal: notes for Claude Code

Journal and tarot web app. Public repo: no secrets, real domains or personal data.

## Stack
- `client/`: React + Vite. This is the current front end.
- `server/`: FastAPI + PostgreSQL + Alembic, port 8000
- `app/`: the old Flutter front end, replaced by `client/`. Don't build new features there.

## Run and build
```bash
cd client && npm install && npm run dev   # :3000, proxies /api to :8000
cd client && npm run build                # writes to server/static/ and empties it first
```
The server runs in Docker from `server/`; its compose file expects an external `proxy` network and a `.env`.

## Deploy
Run `bash deploy.sh` from the repo root, only when asked: it changes the live app. The script is gitignored and local to this laptop. Static files are baked into the image, so a rebuild is always needed.

## Conventions
- Accessibility comes first: large text, strong contrast, plain labels.
- Database changes need a new Alembic migration in `server/alembic/versions/`.
- If a fix "isn't showing", check which component the user is looking at before blaming caching.
- Backup and restore: `ops/backup-devinejournal.sh`, `ops/RESTORE.md`.
