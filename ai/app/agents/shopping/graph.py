"""Wiring only: nodes and edges. Everything is injected, so tests can pass fakes."""

from langchain_core.language_models import BaseChatModel
from langchain_core.tools import BaseTool
from langgraph.checkpoint.base import BaseCheckpointSaver
from langgraph.graph import START, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition

from app.agents.shopping.nodes import make_agent_node
from app.agents.shopping.state import ShoppingState


def build_graph(
    llm: BaseChatModel,
    tools: list[BaseTool],
    checkpointer: BaseCheckpointSaver | None = None,
    max_history_tokens: int | None = None,
):
    builder = StateGraph(ShoppingState)

    builder.add_node("agent", make_agent_node(llm.bind_tools(tools), max_history_tokens))
    builder.add_node("tools", ToolNode(tools))

    builder.add_edge(START, "agent")
    # Route to tools if the LLM requests a tool; otherwise finish.
    builder.add_conditional_edges("agent", tools_condition)
    # Return to the agent after tool execution.
    builder.add_edge("tools", "agent")

    return builder.compile(checkpointer=checkpointer)
