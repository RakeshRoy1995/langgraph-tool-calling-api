import os

# Required settings, so tests run without a real .env (e.g. in CI). Tests never call these URLs.
os.environ.setdefault("PRODUCTS_API_URL", "http://products.test")
os.environ.setdefault("PRODUCTS_DETAILS_API_URL", "http://products-details.test/v2")
# Tests use in-memory conversation storage, never a real Redis.
os.environ.setdefault("CHECKPOINTER", "memory")
