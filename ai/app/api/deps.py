from fastapi import Request


def get_graph(request: Request):
    """The compiled graph, built once at startup in main.lifespan."""
    return request.app.state.graph


def get_checkpointer(request: Request):
    """The conversation-memory store, opened at startup in main.lifespan."""
    return request.app.state.checkpointer
