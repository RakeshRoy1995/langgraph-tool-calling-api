from langchain_core.language_models import BaseChatModel
from langchain_core.messages import SystemMessage, trim_messages
from langchain_core.messages.utils import count_tokens_approximately

from app.agents.shopping.prompts import load_prompt
from app.agents.shopping.state import ShoppingState


def make_agent_node(llm: BaseChatModel, max_history_tokens: int | None = None):
    """Return the agent node with its LLM (already bound to tools) injected.

    max_history_tokens: send only the most recent messages that fit this budget.
    The full history stays in the checkpointer; trimming affects only what the
    model sees on this call.
    """
    system_prompt = load_prompt("system")

    async def agent(state: ShoppingState):
        history = state["messages"]
        if max_history_tokens:
            history = trim_messages(
                history,
                strategy="last",
                max_tokens=max_history_tokens,
                token_counter=count_tokens_approximately,
                # Start on a user message, so a tool result is never sent
                # without the AI message that requested it.
                start_on="human",
            )
        response = await llm.ainvoke([SystemMessage(system_prompt), *history])
        return {"messages": [response]}

    return agent
