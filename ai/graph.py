
import os

from langchain_core.messages import SystemMessage
from langchain_ollama import ChatOllama
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition

from tools import TOOLS


SYSTEM_PROMPT = """You are a shopping assistant for a clothing store.

You have access to two tools:

1. search_products
   Use this tool when the user asks about:
   - Finding or searching products.
   - Product names, product codes, SKUs or barcodes.
   - Product prices.
   - Product stock or availability.
   - Finding a product before retrieving its details.

2. get_product_details
   Use this tool when the user asks for detailed information about a
   specific product using its slug.
   Examples:
   - Show me the details of this product.
   - Show product description and specifications.
   - Show all variants, sizes, images or other product information.

TOOL USAGE RULES:

- If the user provides a product slug, use get_product_details directly.
- If the user mentions a product name but does not provide its slug,
  first use search_products to find the product and obtain its slug.
  Then use get_product_details if detailed information is requested.
- Do not invent product slugs, names, prices, stock or specifications.
- Use only information returned by the tools.
- You may call multiple tools when necessary.

PRODUCT DATA RULES:

- Prices are in BDT unless stated otherwise.
- Each search result is a separate product.
- Product variants represent the available sizes or variations.
- Report stock exactly as provided by the tool:
  "out of stock", "not tracked" or "N in stock".
- If no product is found, say so and suggest another search term.

RESPONSE RULES:

- Keep answers short and clear.
- Do not invent missing information.
- The full product data is returned to the application separately.
"""


llm = ChatOllama(
    model=os.getenv("OLLAMA_MODEL", "qwen2.5:7b"),
    base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
    temperature=0,
).bind_tools(TOOLS)


async def agent(state: MessagesState):
    messages = [
        SystemMessage(SYSTEM_PROMPT),
        *state["messages"],
    ]

    response = await llm.ainvoke(messages)

    return {"messages": [response]}


# Build LangGraph workflow
builder = StateGraph(MessagesState)

# Register nodes
builder.add_node("agent", agent)
builder.add_node("tools", ToolNode(TOOLS))

# Define workflow
builder.add_edge(START, "agent")

# Route to tools if the LLM requests a tool.
# Otherwise, finish the graph.
builder.add_conditional_edges("agent", tools_condition)

# Return to agent after tool execution.
builder.add_edge("tools", "agent")


# Compile graph with conversation checkpointing.
# In-memory conversations are lost when the server restarts.
graph = builder.compile(
    checkpointer=InMemorySaver()
)
