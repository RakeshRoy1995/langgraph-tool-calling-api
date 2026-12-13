"""HTTP client for the products backend. No LangChain here: plain async functions."""

from urllib.parse import quote

import httpx

from app.core.config import get_settings
from app.core.exceptions import ProductsAPIError


class ProductsClient:
    def __init__(self) -> None:
        settings = get_settings()
        self._search_url = settings.products_api_url.rstrip("/")
        self._details_url = settings.products_details_api_url.rstrip("/")
        self._details_headers = {"currencyCode": settings.products_currency_code}
        # One shared connection pool for the whole app.
        # Default headers here are sent on EVERY request to the products backend.
        self._http = httpx.AsyncClient(
            timeout=settings.http_timeout,
            headers={"appCode": settings.products_app_code},
        )

    async def aclose(self) -> None:
        await self._http.aclose()

    async def _get(self, url: str, **kwargs):
        try:
            response = await self._http.get(url, **kwargs)
        except httpx.HTTPError as error:
            raise ProductsAPIError(f"Products API is unreachable: {error}") from error

        try:
            data = response.json()
        except ValueError as error:
            raise ProductsAPIError("Invalid JSON response from Products API") from error

        if response.status_code != 200:
            fallback = f"Products API returned {response.status_code}"
            message = data.get("error", fallback) if isinstance(data, dict) else fallback
            raise ProductsAPIError(message, status_code=response.status_code)
        return data

    async def search(self, query: str, limit: int, offset: int) -> dict:
        """Search active products; returns {"total", "offset", "results": [product, ...]}.

        The backend pages by `page` (not offset), wraps results as
        {"data": {"count", "rows"}}, and answers 404 when nothing matches.
        """
        page = offset // limit + 1
        params = {"q": query, "limit": limit, "page": page}
        try:
            data = await self._get(f"{self._search_url}/products", params=params)
        except ProductsAPIError as error:
            if error.status_code == 404:
                return {"total": 0, "offset": offset, "results": []}
            raise
        body = data.get("data") if isinstance(data, dict) else None
        if not isinstance(body, dict):
            raise ProductsAPIError("Unexpected search response from Products API")
        return _page_result(body, page, limit)

    async def find_categories(self, query: str) -> list[dict]:
        """Categories that contain products matching the keyword: [{id, title, slug, parent_id}]."""
        try:
            data = await self._get(
                f"{self._search_url}/product-categories-options", params={"q": query}
            )
        except ProductsAPIError as error:
            if error.status_code == 404:
                return []
            raise
        return (data.get("data") if isinstance(data, dict) else None) or []

    async def get_category_products(
        self,
        category_slug: str,
        limit: int,
        offset: int,
        query: str | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
        sort_by_price: str | None = None,  # "asc" | "desc"
    ) -> dict:
        """Products in a category; returns {"total", "offset", "results": [product, ...]}.

        The backend answers 404 both for an unknown category and for no matches.
        """
        page = offset // limit + 1
        params = {"limit": limit, "page": page}
        if query:
            params["q"] = query
        if min_price is not None:
            params["min_price"] = min_price
        if max_price is not None:
            params["max_price"] = max_price
        if sort_by_price:
            params.update(order="price", direction=sort_by_price)

        url = f"{self._search_url}/categories/{quote(category_slug, safe='')}/products"
        try:
            data = await self._get(url, params=params)
        except ProductsAPIError as error:
            if error.status_code == 404:
                return {"total": 0, "offset": offset, "results": []}
            raise
        body = data.get("data") if isinstance(data, dict) else None
        if not isinstance(body, dict):
            raise ProductsAPIError("Unexpected category response from Products API")
        return _page_result(body, page, limit)

    async def get_details(self, slug: str) -> dict:
        """Return the raw response; its "data" key holds the product."""
        data = await self._get(f"{self._details_url}/products/{slug}", headers=self._details_headers)
        product = data.get("data") if isinstance(data, dict) else None
        if not isinstance(product, dict):
            message = data.get("message") if isinstance(data, dict) else None
            raise ProductsAPIError(message or f"No product found for slug '{slug}'")
        return data

    async def get_variants(self, slug: str) -> list[dict]:
        """Sizes/variants with real-time stock. The details endpoint no longer includes them."""
        data = await self._get(
            f"{self._details_url}/products/{slug}/variants", headers=self._details_headers
        )
        body = data.get("data") if isinstance(data, dict) else None
        return (body or {}).get("product_variants") or []


def _page_result(body: dict, page: int, limit: int) -> dict:
    """Backend {"count", "rows"} -> the {"total", "offset", "results"} shape the tools use."""
    return {
        "total": body.get("count", 0),
        "offset": (page - 1) * limit,
        "results": body.get("rows") or [],
    }


_client: ProductsClient | None = None


def get_products_client() -> ProductsClient:
    global _client
    if _client is None:
        _client = ProductsClient()
    return _client


async def close_products_client() -> None:
    global _client
    if _client is not None:
        await _client.aclose()
        _client = None
