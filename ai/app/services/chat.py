"""Run one chat turn through the graph and shape the API response."""

import uuid

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, ToolMessage

from app.schemas.chat import ChatResponse, HistoryMessage, ToolCallInfo


def _messages_since_last_human(messages: list[BaseMessage]) -> list[BaseMessage]:
    """The messages produced while answering the latest user message, oldest first."""
    new_messages = []
    for message in reversed(messages):
        if isinstance(message, HumanMessage):
            break
        new_messages.append(message)
    return list(reversed(new_messages))


def _collect_tool_calls(messages: list[BaseMessage]) -> list[ToolCallInfo]:
    return [
        ToolCallInfo(name=call["name"], args=call["args"])
        for message in messages
        if isinstance(message, AIMessage)
        for call in message.tool_calls
    ]


def _collect_products(messages: list[BaseMessage]) -> list[dict]:
    """Full API results come from the tool artifacts (not shown to the model).

    search_products     -> {"total", "offset", "results": [product, ...]}
    get_product_details -> {"success", "message", "data": product, "status_code"}
    """
    products_by_id: dict = {}
    for message in messages:
        if not (isinstance(message, ToolMessage) and isinstance(message.artifact, dict)):
            continue
        artifact = message.artifact
        if isinstance(artifact.get("data"), dict):
            # The full details replace a search result for the same product.
            product = artifact["data"]
            products_by_id[product.get("id", product.get("slug"))] = product
        for product in artifact.get("results", []):
            products_by_id.setdefault(product["id"], product)
    return list(products_by_id.values())


async def run_chat(graph, message: str, thread_id: str | None) -> ChatResponse:
    thread_id = thread_id or str(uuid.uuid4())
    config = {"configurable": {"thread_id": thread_id}}

    state = await graph.ainvoke({"messages": [HumanMessage(message)]}, config)

    new_messages = _messages_since_last_human(state["messages"])
    final = state["messages"][-1]
    reply = final.content if not isinstance(final, ToolMessage) else ""

    return ChatResponse(
        thread_id=thread_id,
        message=reply,
        tool_calls=_collect_tool_calls(new_messages),
        products=_collect_products(new_messages),
    )


async def get_history(graph, thread_id: str) -> list[HistoryMessage]:
    """User and assistant text of a thread; tool calls and results are left out."""
    state = await graph.aget_state({"configurable": {"thread_id": thread_id}})
    history = []
    for message in state.values.get("messages", []):
        if isinstance(message, HumanMessage):
            history.append(HistoryMessage(role="user", content=message.content))
        elif isinstance(message, AIMessage) and message.content:
            history.append(HistoryMessage(role="assistant", content=message.content))
    return history
