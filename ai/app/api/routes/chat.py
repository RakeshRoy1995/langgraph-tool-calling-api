from fastapi import APIRouter, Depends, Response

from app.api.deps import get_checkpointer, get_graph
from app.schemas.chat import ChatRequest, ChatResponse, HistoryMessage
from app.services.chat import get_history, run_chat

router = APIRouter(tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest, graph=Depends(get_graph)):
    return await run_chat(graph, request.message, request.thread_id)


@router.get("/chat/{thread_id}", response_model=list[HistoryMessage])
async def history(thread_id: str, graph=Depends(get_graph)):
    """The stored conversation (user and assistant messages) of a thread."""
    return await get_history(graph, thread_id)


@router.delete("/chat/{thread_id}", status_code=204)
async def forget(thread_id: str, checkpointer=Depends(get_checkpointer)):
    """Delete a thread's stored memory, so the next message starts fresh."""
    await checkpointer.adelete_thread(thread_id)
    return Response(status_code=204)
