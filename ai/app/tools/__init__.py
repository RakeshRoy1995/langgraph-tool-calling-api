from app.tools.products import (
    find_categories,
    get_product_details,
    get_products_by_category,
    search_products,
)

# Registry of every tool the shopping agent can use.
TOOLS = [search_products, get_product_details, find_categories, get_products_by_category]

__all__ = [
    "TOOLS",
    "search_products",
    "get_product_details",
    "find_categories",
    "get_products_by_category",
]
