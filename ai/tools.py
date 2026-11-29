import json
import os
from typing import Literal

import httpx
from langchain_core.tools import tool

PRODUCTS_API_URL = os.getenv("PRODUCTS_API_URL", "http://localhost:3000").rstrip("/")


def _stock_label(stock):
    """Spell stock out so the model can't confuse 0 (sold out) with null (not tracked)."""
    if stock is None:
        return "not tracked"
    if stock <= 0:
        return "out of stock"
    return f"{stock} in stock"


def _compact(product: dict) -> dict:
    """Keep only the fields the model needs, so small local models stay focused."""
    return {
        "id": product["id"],
        "title": (product.get("title") or "").strip(),
        "product_code": product.get("product_code"),
        "status": product.get("status"),
        "min_price": product.get("min_price"),
        "max_price": product.get("max_price"),
        "variants": [
            {
                "title": v.get("title"),
                "sku": v.get("sku"),
                "barcode": v.get("barcode"),
                "sell_price": v.get("sell_price"),
                "stock": _stock_label(v.get("stock")),
                "status": v.get("status"),
            }
            for v in product.get("variants", [])
        ],
    }


# content_and_artifact: the tool returns (content, artifact).
# - content  -> compact JSON the model reads
# - artifact -> the full API response, NOT sent to the model; /chat returns it to the client
@tool(response_format="content_and_artifact")
async def search_products(
    query: str,
    status: Literal["active", "inactive", "archive", "all"] = "active",
    limit: int = 5,
    offset: int = 0,
) -> tuple[str, dict | None]:
    """Search the product catalog.

    Matches product title, product code and slug, and variant SKU or barcode.
    Use a short keyword (e.g. "polo", "panjabi"), a product code (e.g. "270008"),
    a SKU (e.g. "270008-XS") or a barcode.

    Args:
        query: Search text, at least 2 characters.
        status: Product status filter. Use "all" if the user asks about inactive
            or archived products, or if an "active" search finds nothing.
        limit: Number of products to return (1-20).
        offset: Number of products to skip, for the next page of results.
    """
    params = {
        "q": query,
        "status": status,
        "limit": max(1, min(limit, 20)),
        "offset": max(0, offset),
    }
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(f"{PRODUCTS_API_URL}/products/search", params=params)
    except httpx.HTTPError as error:
        return json.dumps({"error": f"Products API is unreachable: {error}"}), None

    data = response.json()
    if response.status_code != 200:
        error = data.get("error", f"Products API returned {response.status_code}")
        return json.dumps({"error": error}), None

    content = {
        "total": data["total"],
        "offset": data["offset"],
        "results": [_compact(p) for p in data["results"]],
    }
    return json.dumps(content, ensure_ascii=False), data


TOOLS = [search_products]
