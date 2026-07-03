from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
from .routers import auth, entries, photos, voice_memos, daily_card

# Content-hashed bundles never change under a given name → cache them hard.
IMMUTABLE_CACHE = "public, max-age=31536000, immutable"
# index.html (and other un-hashed root files) must be revalidated every load,
# otherwise browsers heuristic-cache the SPA shell and keep loading stale asset
# hashes — new deploys stay invisible until a hard refresh.
NO_CACHE = "no-cache"


class ImmutableStaticFiles(StaticFiles):
    """StaticFiles that tags every response as immutably cacheable (for /assets)."""

    async def get_response(self, path, scope):
        response = await super().get_response(path, scope)
        response.headers["Cache-Control"] = IMMUTABLE_CACHE
        return response

app = FastAPI(title="DevineJournal", docs_url="/api/docs", redoc_url=None)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:8000",
        "https://journal.devinetarot.net",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,    prefix="/api")
app.include_router(entries.router, prefix="/api")
app.include_router(photos.router,  prefix="/api")
app.include_router(voice_memos.router, prefix="/api")
app.include_router(daily_card.router, prefix="/api")

@app.get("/api/health")
def health():
    return {"status": "ok", "version": "0.1.0"}

# Serve React/Vite build — assets directory mounted for hashed bundles
static_dir = Path(__file__).parent.parent / "static"
assets_dir = static_dir / "assets"
if assets_dir.exists():
    app.mount("/assets", ImmutableStaticFiles(directory=str(assets_dir)), name="static-assets")

# SPA catch-all: serve static files that exist, otherwise index.html for client-side routing.
# Must be registered AFTER all /api routes so API paths are never intercepted.
@app.get("/{full_path:path}", include_in_schema=False)
async def serve_spa(full_path: str):
    # Resolve and confine to static_dir — this handler uses a raw FileResponse
    # without StaticFiles' own traversal guard, so an encoded ".." must not be
    # able to read files outside the build (e.g. server source).
    static_root = static_dir.resolve()
    candidate = (static_dir / full_path).resolve()
    if candidate.is_file() and static_root in candidate.parents:
        return FileResponse(candidate, headers={"Cache-Control": NO_CACHE})
    index = static_dir / "index.html"
    if index.exists():
        return FileResponse(index, headers={"Cache-Control": NO_CACHE})
    return {"error": "frontend not built"}
