import uuid
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from langchain_core.messages import AIMessage , HumanMessage , ToolMessage
from pydantic import BaseModel , Field

from graph import graph

app = FastAPI( title = "Commerce Api")

class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    thread_id: str | None = None
    
class ToolCallInfo(BaseModel):
    name: str
    args: dict

class ChatResponse(BaseModel):
    message: str
    thread_id: str
    tool_calls: list[ToolCallInfo]
    products : list[dict] 
    
@app.get('/health')
async def health():
    return { "status" : "ok" }

@app.post('/chat' , response_model=ChatResponse)
async def chat(request: ChatRequest):
    thread_id = request.thread_id or str(uuid.uuid4())
    config = { "configurable" : {"thread_id": thread_id} }
    
    state = await graph.ainvoke(
        { "messages" : [HumanMessage(request.message)] },
        config
    )
    
    # Collect the tool calls made while answering this message.
    new_messages = []
    for message in reversed(state["messages"]):
        if isinstance(message, HumanMessage):
            break
        new_messages.append(message)
        
    tool_calls = [
        ToolCallInfo(name=call["name"], args=call["args"])
        for message in reversed(new_messages)
        if isinstance(message, AIMessage)
        for call in message.tool_calls
    ]
    
    # Full API results come from the tool artifacts (not shown to the model).
    # search_products  -> {"total", "offset", "results": [product, ...]}
    # get_product_details -> {"success", "message", "data": product, "status_code"}
    products_by_id: dict = {}
    for message in reversed(new_messages):
        if not (isinstance(message, ToolMessage) and isinstance(message.artifact, dict)):
            continue
        artifact = message.artifact
        if isinstance(artifact.get("data"), dict):
            # The full details replace a search result for the same product.
            product = artifact["data"]
            products_by_id[product.get("id", product.get("slug"))] = product
        for product in artifact.get("results", []):
            products_by_id.setdefault(product["id"], product)
    products: list[dict] = list(products_by_id.values())

    final = state["messages"][-1]
    reply = final.content if not isinstance(final, ToolMessage) else ""

    return ChatResponse(
        thread_id=thread_id,
        message=reply,
        tool_calls=tool_calls,
        products=products,
    )
    
if __name__ == "__main__":
    # Lets you start the server with `python server.py` (or VS Code's Run button).
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)