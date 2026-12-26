import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from src.limiter import limiter
from src.nis.lekhana.router import router as lekhana_router
from src.nis.manana.router import router as manana_router
from src.nis.orchestrator import get_session_status
from src.nis.pathana.router import router as pathana_router
from src.nis.pravachana.router import router as pravachana_router
from src.nis.shravana.router import router as shravana_router
from src.session import list_books, load_book

app = FastAPI(title="Nisrit API", version="2.0")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

frontend_url = os.getenv("FRONTEND_URL", "*")
allow_origins = [frontend_url] if frontend_url != "*" else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(pathana_router)
app.include_router(shravana_router)
app.include_router(lekhana_router)
app.include_router(manana_router)
app.include_router(pravachana_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/books")
def books() -> list[dict]:
    return list_books()


@app.get("/api/status/{book_id}")
def session_status(book_id: str) -> dict[str, object]:
    session = load_book(book_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Book not found.")
    return get_session_status(session)
