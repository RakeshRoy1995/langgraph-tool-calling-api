import os
import re
import html
import json
from typing import Literal
import httpx
from langchain_core.tools import tool

PRODUCTS_API_URL = os.getenv("PRODUCTS_API_URL" , "http://localhost:3000").rstrip("/")
PRODUCTS_DETAILS_API_URL = os.getenv("PRODUCTS_DETAILS_API_URL" , "http://localhost:3001/v2").rstrip("/")

def _stock_label(stock):
    """Spell stock out so the model can't confuse 0 (sold out) with null (not tracked)."""
    if stock is None:
        return "not tracked"
    elif stock <= 0:
        return "out of stock"
    else:
        return f"{stock} in stock"


def _plain_text(value) -> str:
    """Turn the API's HTML snippets into plain text for the model."""
    if not value:
        return ""
    text = re.sub(r"<style.*?</style>", " ", value, flags=re.S | re.I)
    text = re.sub(r"<(br|/p|/li)\s*/?>", "\n", text, flags=re.I)
    text = re.sub(r"<li[^>]*>", "- ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", "", text)
    text = html.unescape(text).replace("\xa0", " ")
    lines = (re.sub(r"[ \t]+", " ", line).strip() for line in text.splitlines())
    return "\n".join(line for line in lines if line)


def _compact_details(product: dict) -> dict:
    """Keep only what the model needs from the product-details response."""
    variants = []
    for v in product.get("product_variants") or []:
        stocks = v.get("stocks") or []
        quantity = sum(s.get("available_quantity") or 0 for s in stocks) if stocks else None
        variants.append({
            "id": v.get("id"),
            "options": {a.get("title"): a.get("value") for a in v.get("pva") or []},
            "price": v.get("product_price_after_discount", v.get("sell_price")),
            "discount": v.get("discount_amount"),
            "online_stock": _stock_label(quantity),
            "in_store": bool(v.get("store_stock")),
        })
    return {
        "id": product.get("id"),
        "title": product.get("title"),
        "slug": product.get("slug"),
        "code": product.get("code"),
        "brand": product.get("brand"),
        "category": product.get("breadcrumbs"),
        "color": (product.get("product_style_color") or {}).get("title"),
        "currency": product.get("currency"),
        "price": product.get("sell_price"),
        "discount": product.get("discount_amount"),
        "promotion": product.get("promotion"),
        "available_online": product.get("has_website_stock"),
        "available_in_store": product.get("has_store_stock"),
        "link": product.get("dp_link"),
        "description": _plain_text(product.get("description")),
        "details": _plain_text(product.get("details")),
        "specifications": {
            (s.get("specification") or {}).get("title"): _plain_text(s.get("details"))
            for s in product.get("product_specifications") or []
        },
        "variants": variants,
    }

def _compact(product: dict) -> dict:
    """Keep only the fields the model needs, so small local models stay focused."""
    return {
        "id": product["id"],
        "title": (product.get("title") or "").strip(),
        "slug": product.get("slug"),  # needed to call get_product_details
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



@tool(response_format="content_and_artifact")
async def get_product_details(slug: str) -> tuple[str, dict | None]:
    """Get complete details of a product using its slug.

    Use this tool when the user wants detailed information about a
    specific product, such as its description, specifications,
    images, variants, prices, or other product information.

    Args:
        slug: The unique product slug.
    """
    try:
        
        headers = {
            "currencyCode": "BDT",
            "appCode": "ilyn-bd",
        }
        
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(
                f"{PRODUCTS_DETAILS_API_URL}/products/{slug}",
                headers=headers,
            )
    except httpx.HTTPError as error:
        return json.dumps({
            "error": f"Products API is unreachable: {error}"
        }), None

    try:
        data = response.json()
    except ValueError:
        return json.dumps({
            "error": "Invalid JSON response from Products API"
        }), None

    if response.status_code != 200:
        error = data.get(
            "error",
            f"Products API returned {response.status_code}"
        ) if isinstance(data, dict) else f"Products API returned {response.status_code}"

        return json.dumps({"error": error}), None

    product = data.get("data") if isinstance(data, dict) else None
    if not isinstance(product, dict):
        message = data.get("message") if isinstance(data, dict) else None
        return json.dumps({"error": message or f"No product found for slug '{slug}'"}), None

    # Model gets the compact plain-text version; the client gets the full response.
    return json.dumps(_compact_details(product), ensure_ascii=False), data


TOOLS = [search_products , get_product_details]    
    