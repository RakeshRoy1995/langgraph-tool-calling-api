import sys
from contextlib import asynccontextmanager
from pathlib import Path

if __package__ in (None, ""):
    # Run as a plain script (`python app/main.py` / VS Code Run button):
    # put the ai/ folder on the path so `import app...` works.
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import FastAPI

from app.agents.shopping.graph import build_graph
from app.api.routes import chat, health
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import setup_logging
from app.llm.factory import get_llm
from app.memory.checkpointer import open_checkpointer
from app.services.products_client import close_products_client
from app.tools import TOOLS


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: build everything once. The checkpointer holds a Redis connection
    # for the app's lifetime and closes it on shutdown.
    async with open_checkpointer() as checkpointer:
        app.state.checkpointer = checkpointer
        app.state.graph = build_graph(
            llm=get_llm(),
            tools=TOOLS,
            checkpointer=checkpointer,
            max_history_tokens=get_settings().max_history_tokens,
        )
        yield
    # Shutdown: release connections.
    await close_products_client()


def create_app() -> FastAPI:
    settings = get_settings()
    setup_logging(settings.log_level)

    app = FastAPI(title=settings.app_name, lifespan=lifespan)
    register_exception_handlers(app)
    app.include_router(health.router)
    app.include_router(chat.router)
    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    settings = get_settings()
    uvicorn.run(app, host=settings.host, port=settings.port)
