import asyncio
import json

from app.core.exceptions import ProductsAPIError
from app.tools import products as tools_module


class FakeClient:
    def __init__(self, search=None, details=None, error=None, variants=None, variants_error=None):
        self._search, self._details, self._error = search, details, error
        self._variants, self._variants_error = variants or [], variants_error

    async def search(self, **kwargs):
        if self._error:
            raise ProductsAPIError(self._error)
        self.search_kwargs = kwargs
        return self._search

    async def get_details(self, slug):
        if self._error:
            raise ProductsAPIError(self._error)
        return self._details

    async def get_variants(self, slug):
        if self._error or self._variants_error:
            raise ProductsAPIError(self._error or self._variants_error)
        return self._variants


def _call(tool, args):
    """Invoke a content_and_artifact tool the way ToolNode does."""
    call = {"name": tool.name, "args": args, "id": "1", "type": "tool_call"}
    return asyncio.run(tool.ainvoke(call))


def test_search_products_clamps_limit_and_returns_artifact(monkeypatch):
    raw = {"total": 1, "offset": 0, "results": [{"id": 1, "title": "Polo", "sell_price": 100}]}
    client = FakeClient(search=raw)
    monkeypatch.setattr(tools_module, "get_products_client", lambda: client)

    msg = _call(tools_module.search_products, {"query": "polo", "limit": 99})

    assert client.search_kwargs["limit"] == 20
    assert json.loads(msg.content)["results"][0]["title"] == "Polo"
    assert msg.artifact == raw


def test_tool_returns_error_json_when_api_fails(monkeypatch):
    monkeypatch.setattr(tools_module, "get_products_client", lambda: FakeClient(error="down"))

    msg = _call(tools_module.get_product_details, {"slug": "x"})

    assert json.loads(msg.content) == {"error": "down"}
    assert msg.artifact is None


class _Response:
    def __init__(self, status_code, body):
        self.status_code, self._body = status_code, body

    def json(self):
        return self._body


def _client_returning(monkeypatch, status_code, body):
    from app.services import products_client

    client = products_client.ProductsClient()
    seen = {}

    async def fake_get(url, **kwargs):
        seen.update(kwargs)
        return _Response(status_code, body)

    monkeypatch.setattr(client._http, "get", fake_get)
    return client, seen


def test_client_search_normalizes_backend_response(monkeypatch):
    body = {"success": True, "data": {"count": 12, "rows": [{"id": 1}]}}
    client, seen = _client_returning(monkeypatch, 200, body)

    data = asyncio.run(client.search(query="polo", limit=5, offset=10))

    assert seen["params"] == {"q": "polo", "limit": 5, "page": 3}
    assert data == {"total": 12, "offset": 10, "results": [{"id": 1}]}


def test_client_search_treats_404_as_no_results(monkeypatch):
    client, _ = _client_returning(monkeypatch, 404, {"error": "Product not found!"})

    data = asyncio.run(client.search(query="zzz", limit=5, offset=0))

    assert data == {"total": 0, "offset": 0, "results": []}


NESTED_VARIANT = {
    "id": 9, "sell_price": 3950, "product_price_after_discount": 1499.03,
    "stocks": [{"available_quantity": 29}],
    "pva": [{"attribute": {"title": "SIZE"}, "attribute_value": {"value": "XS"}}],
}


def test_product_details_merges_variants(monkeypatch):
    details = {"success": True, "data": {"id": 1, "slug": "p", "title": "Panjabi"}}
    client = FakeClient(details=details, variants=[NESTED_VARIANT])
    monkeypatch.setattr(tools_module, "get_products_client", lambda: client)

    msg = _call(tools_module.get_product_details, {"slug": "p"})

    variant = json.loads(msg.content)["variants"][0]
    assert variant["options"] == {"SIZE": "XS"}
    assert variant["online_stock"] == "29 in stock"
    assert variant["price"] == 1499.03
    assert msg.artifact["data"]["product_variants"] == [NESTED_VARIANT]


def test_product_details_survives_variants_failure(monkeypatch):
    details = {"success": True, "data": {"id": 1, "slug": "p", "title": "Panjabi"}}
    client = FakeClient(details=details, variants_error="down")
    monkeypatch.setattr(tools_module, "get_products_client", lambda: client)

    msg = _call(tools_module.get_product_details, {"slug": "p"})

    content = json.loads(msg.content)
    assert content["title"] == "Panjabi"
    assert content["variants"] == "unavailable right now"


def test_client_category_products_builds_params_and_normalizes(monkeypatch):
    body = {"success": True, "data": {"count": 579, "rows": [{"id": 1}], "meta": {}}}
    client, seen = _client_returning(monkeypatch, 200, body)

    data = asyncio.run(client.get_category_products(
        category_slug="panjabi", limit=5, offset=5, max_price=3000, sort_by_price="asc",
    ))

    assert seen["params"] == {"limit": 5, "page": 2, "max_price": 3000, "order": "price", "direction": "asc"}
    assert data == {"total": 579, "offset": 5, "results": [{"id": 1}]}


def test_client_category_products_404_is_empty(monkeypatch):
    client, _ = _client_returning(monkeypatch, 404, {"error": "There is no product in this category"})

    data = asyncio.run(client.get_category_products(category_slug="nope", limit=5, offset=0))

    assert data == {"total": 0, "offset": 0, "results": []}


def test_get_products_by_category_tool(monkeypatch):
    raw = {"total": 1, "offset": 0, "results": [{"id": 1, "title": "Panjabi", "sell_price": 2750}]}

    class Client:
        async def get_category_products(self, **kwargs):
            self.kwargs = kwargs
            return raw

    client = Client()
    monkeypatch.setattr(tools_module, "get_products_client", lambda: client)

    msg = _call(tools_module.get_products_by_category, {"category_slug": "panjabi", "limit": 50})

    assert client.kwargs["limit"] == 20
    assert json.loads(msg.content)["results"][0]["price"] == 2750
    assert msg.artifact == raw
