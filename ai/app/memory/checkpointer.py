"""Conversation memory (LangGraph checkpointer).

Redis (default): conversations survive restarts and are shared by every worker.
Each thread expires after CHECKPOINT_TTL_MINUTES without activity (reading or
writing it resets the clock). Needs Redis 8+ or Redis Stack (RedisJSON + RediSearch).

Memory: InMemorySaver, for tests and quick local runs; lost on restart.
"""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from langgraph.checkpoint.base import BaseCheckpointSaver
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.checkpoint.redis.aio import AsyncRedisSaver

from app.core.config import get_settings


@asynccontextmanager
async def open_checkpointer() -> AsyncGenerator[BaseCheckpointSaver]:
    """Open the configured checkpointer for the app's lifetime and close it afterwards."""
    settings = get_settings()
    if settings.checkpointer == "memory":
        yield InMemorySaver()
        return

    ttl = None
    if settings.checkpoint_ttl_minutes:
        ttl = {"default_ttl": settings.checkpoint_ttl_minutes, "refresh_on_read": True}

    async with AsyncRedisSaver.from_conn_string(settings.redis_url, ttl=ttl) as saver:
        await saver.asetup()  # creates the search indexes on first run; safe to repeat
        yield saver
