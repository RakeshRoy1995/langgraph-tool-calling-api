"""Pure functions that shrink API responses into what the model needs."""

import html
import re


def stock_label(stock):
    """Spell stock out so the model can't confuse 0 (sold out) with null (not tracked)."""
    if stock is None:
        return "not tracked"
    elif stock <= 0:
        return "out of stock"
    else:
        return f"{stock} in stock"


def plain_text(value) -> str:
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


def compact_search_result(product: dict) -> dict:
    """Keep only the fields the model needs, so small local models stay focused.

    Search results carry no variants or per-size stock: use get_product_details.
    """
    price = product.get("sell_price")
    discount = product.get("discount_amount") or 0
    result = {
        "id": product["id"],
        "title": ((product.get("product_i18n") or {}).get("title") or product.get("title") or "").strip(),
        "slug": product.get("slug"),  # needed to call get_product_details
        "product_code": product.get("product_code"),
        "currency": product.get("currency"),
        "price": price,
        "available_online": product.get("has_website_stock"),
        "available_in_store": product.get("has_store_stock"),
        "colors": product.get("total_color_variant"),
    }
    if discount and price is not None:
        # Pre-computed so the model doesn't have to do arithmetic.
        result["discounted_price"] = round(price - discount, 2)
    return result


def _variant_option(pva: dict) -> tuple:
    """One variant option, e.g. ("SIZE", "XS").

    The variants endpoint nests them ({"attribute": {"title"}, "attribute_value": {"value"}});
    older responses had flat {"title", "value"}.
    """
    title = pva.get("title") or (pva.get("attribute") or {}).get("title")
    value = pva.get("value") or (pva.get("attribute_value") or {}).get("value")
    return title, value


def compact_details(product: dict) -> dict:
    """Keep only what the model needs from the product-details response."""
    variants = []
    for v in product.get("product_variants") or []:
        stocks = v.get("stocks") or []
        quantity = sum(s.get("available_quantity") or 0 for s in stocks) if stocks else None
        variants.append({
            "id": v.get("id"),
            "options": dict(_variant_option(a) for a in v.get("pva") or []),
            "price": v.get("product_price_after_discount", v.get("sell_price")),
            "discount": v.get("discount_amount"),
            "online_stock": stock_label(quantity),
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
        "description": plain_text(product.get("description")),
        "details": plain_text(product.get("details")),
        "specifications": {
            (s.get("specification") or {}).get("title"): plain_text(s.get("details"))
            for s in product.get("product_specifications") or []
        },
        "variants": variants,
    }
