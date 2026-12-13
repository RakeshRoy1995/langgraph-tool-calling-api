"""Run the real graph and /chat route with a scripted fake LLM: no Ollama, no backend."""

from fastapi.testclient import TestClient
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage
from langchain_core.tools import tool

from app.agents.shopping.graph import build_graph
from app.api.deps import get_checkpointer, get_graph
from app.main import app
from langgraph.checkpoint.memory import InMemorySaver


class FakeToolLLM(GenericFakeChatModel):
    def bind_tools(self, tools, **kwargs):
        return self


@tool(response_format="content_and_artifact")
async def search_products(query: str) -> tuple[str, dict]:
    """Fake search."""
    return '{"results": []}', {"total": 1, "offset": 0, "results": [{"id": 1, "title": "Polo"}]}


def _fake_graph():
    llm = FakeToolLLM(messages=iter([
        AIMessage("", tool_calls=[{"name": "search_products", "args": {"query": "polo"}, "id": "c1"}]),
        AIMessage("We have 1 polo."),
    ]))
    return build_graph(llm, [search_products], InMemorySaver())


def test_chat_endpoint_returns_reply_tool_calls_and_products():
    graph = _fake_graph()
    app.dependency_overrides[get_graph] = lambda: graph
    try:
        response = TestClient(app).post("/chat", json={"message": "any polo?", "thread_id": "t1"})
    finally:
        app.dependency_overrides.clear()

    body = response.json()
    assert response.status_code == 200
    assert body["message"] == "We have 1 polo."
    assert body["thread_id"] == "t1"
    assert body["tool_calls"] == [{"name": "search_products", "args": {"query": "polo"}}]
    assert body["products"] == [{"id": 1, "title": "Polo"}]


def test_history_and_forget_endpoints():
    checkpointer = InMemorySaver()
    llm = FakeToolLLM(messages=iter([
        AIMessage("", tool_calls=[{"name": "search_products", "args": {"query": "polo"}, "id": "c1"}]),
        AIMessage("We have 1 polo."),
    ]))
    graph = build_graph(llm, [search_products], checkpointer)
    app.dependency_overrides[get_graph] = lambda: graph
    app.dependency_overrides[get_checkpointer] = lambda: checkpointer
    try:
        client = TestClient(app)
        client.post("/chat", json={"message": "any polo?", "thread_id": "t2"})

        history = client.get("/chat/t2").json()
        assert history == [
            {"role": "user", "content": "any polo?"},
            {"role": "assistant", "content": "We have 1 polo."},
        ]

        assert client.delete("/chat/t2").status_code == 204
        assert client.get("/chat/t2").json() == []
    finally:
        app.dependency_overrides.clear()
