from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    thread_id: str | None = None


class ToolCallInfo(BaseModel):
    name: str
    args: dict


class ChatResponse(BaseModel):
    message: str
    thread_id: str
    tool_calls: list[ToolCallInfo]
    products: list[dict]


class HistoryMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str
