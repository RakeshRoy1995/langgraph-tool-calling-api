"""Thin LangChain tool wrappers: validate input, call the service, format output.

response_format="content_and_artifact": the tool returns (content, artifact).
- content  -> compact JSON the model reads
- artifact -> the full API response, NOT sent to the model; /chat returns it to the client
"""

import asyncio
import json
import logging
from typing import Literal

from langchain_core.tools import tool

from app.core.exceptions import ProductsAPIError
from app.services.formatting import compact_details, compact_search_result
from app.services.products_client import get_products_client


logger = logging.getLogger(__name__)


def _error(message: str) -> tuple[str, None]:
    return json.dumps({"error": message}), None


@tool(response_format="content_and_artifact")
async def search_products(
    query: str,
    limit: int = 5,
    offset: int = 0,
) -> tuple[str, dict | None]:
    """Search the catalog of active products.

    Matches product title, product code and slug.
    Use a short keyword (e.g. "polo", "panjabi") or a 6-digit product code.

    Args:
        query: Search text, at least 2 characters.
        limit: Number of products to return (1-20).
        offset: Number of products to skip, for the next page of results.
    """
    try:
        data = await get_products_client().search(
            query=query,
            limit=max(1, min(limit, 20)),
            offset=max(0, offset),
        )
    except ProductsAPIError as error:
        return _error(str(error))

    content = {
        "total": data["total"],
        "offset": data["offset"],
        "results": [compact_search_result(p) for p in data["results"]],
    }
    return json.dumps(content, ensure_ascii=False), data


@tool(response_format="content_and_artifact")
async def get_product_details(slug: str) -> tuple[str, dict | None]:
    """Get complete details of a product using its slug.

    Use this tool when the user wants detailed information about a
    specific product, such as its description, specifications,
    images, variants, prices, or other product information.

    Args:
        slug: The unique product slug.
    """
    client = get_products_client()
    # Details and variants (sizes + live stock) are separate endpoints: fetch both at once.
    details, variants = await asyncio.gather(
        client.get_details(slug), client.get_variants(slug), return_exceptions=True
    )
    if isinstance(details, ProductsAPIError):
        return _error(str(details))
    if isinstance(details, BaseException):
        raise details

    product = details["data"]
    if isinstance(variants, BaseException):
        if not isinstance(variants, ProductsAPIError):
            raise variants
        logger.warning("Variants for %s unavailable: %s", slug, variants)
        compact = compact_details(product)
        compact["variants"] = "unavailable right now"
    else:
        product["product_variants"] = variants  # the client gets them in the artifact too
        compact = compact_details(product)

    # Model gets the compact plain-text version; the client gets the full response.
    return json.dumps(compact, ensure_ascii=False), details


@tool
async def find_categories(query: str) -> str:
    """Find product categories by keyword, to get a category slug.

    Returns categories that contain products matching the keyword
    (e.g. "panjabi", "shirt", "polo"), each with its title and slug.
    Use the slug with get_products_by_category.

    Args:
        query: A short keyword, at least 2 characters.
    """
    try:
        categories = await get_products_client().find_categories(query)
    except ProductsAPIError as error:
        return _error(str(error))[0]

    # The backend returns every category holding a matching product, in no useful
    # order ("Shirts" before "Panjabi" for "panjabi"): put name matches first.
    keyword = query.strip().lower()

    def name_matches(category: dict) -> bool:
        return keyword in f"{category.get('title', '')} {category.get('slug', '')}".lower()

    categories = sorted(categories, key=lambda c: not name_matches(c))
    return json.dumps(
        [{"title": c.get("title"), "slug": c.get("slug")} for c in categories],
        ensure_ascii=False,
    )


@tool(response_format="content_and_artifact")
async def get_products_by_category(
    category_slug: str,
    query: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    sort_by_price: Literal["asc", "desc"] | None = None,
    limit: int = 5,
    offset: int = 0,
) -> tuple[str, dict | None]:
    """List the products in a category, with optional filters.

    Use this when the user wants to browse a category (e.g. "show me panjabis
    under 3000", "cheapest shirts"). Get the category slug from find_categories
    first, unless you already have it.

    Args:
        category_slug: The category slug, e.g. "panjabi".
        query: Optional keyword to narrow results inside the category.
        min_price: Optional minimum price (BDT).
        max_price: Optional maximum price (BDT).
        sort_by_price: "asc" for cheapest first, "desc" for most expensive first.
        limit: Number of products to return (1-20).
        offset: Number of products to skip, for the next page of results.
    """
    try:
        data = await get_products_client().get_category_products(
            category_slug=category_slug,
            limit=max(1, min(limit, 20)),
            offset=max(0, offset),
            query=query,
            min_price=min_price,
            max_price=max_price,
            sort_by_price=sort_by_price,
        )
    except ProductsAPIError as error:
        return _error(str(error))

    content = {
        "category": category_slug,
        "total": data["total"],
        "offset": data["offset"],
        "results": [compact_search_result(p) for p in data["results"]],
    }
    return json.dumps(content, ensure_ascii=False), data
