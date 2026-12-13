import asyncio

from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage

from app.agents.shopping.nodes import make_agent_node


class RecordingLLM(GenericFakeChatModel):
    seen: list = []

    async def ainvoke(self, messages, *args, **kwargs):
        RecordingLLM.seen = messages
        return AIMessage("ok")


def test_agent_sends_only_recent_history_starting_on_a_user_message():
    old = [HumanMessage("old question " * 200), AIMessage("old answer " * 200)]
    recent = [
        HumanMessage("any polo?"),
        AIMessage("", tool_calls=[{"name": "search_products", "args": {}, "id": "c1"}]),
        ToolMessage("[]", tool_call_id="c1"),
    ]
    agent = make_agent_node(RecordingLLM(messages=iter([])), max_history_tokens=200)

    asyncio.run(agent({"messages": old + recent}))

    sent = RecordingLLM.seen[1:]  # [0] is the system prompt
    assert sent == recent
