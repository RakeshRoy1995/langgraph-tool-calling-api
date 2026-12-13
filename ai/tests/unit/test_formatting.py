from app.services.formatting import compact_details, compact_search_result, plain_text, stock_label


def test_stock_label():
    assert stock_label(None) == "not tracked"
    assert stock_label(0) == "out of stock"
    assert stock_label(-1) == "out of stock"
    assert stock_label(3) == "3 in stock"


def test_plain_text_strips_html():
    html = "<style>p{}</style><p>Soft&nbsp;cotton</p><ul><li>Machine wash</li></ul>"
    assert plain_text(html) == "Soft cotton\n- Machine wash"
    assert plain_text(None) == ""


def test_compact_search_result_keeps_slug_and_computes_discount():
    product = {
        "id": 1, "title": " Polo ", "slug": "polo-1", "product_code": "260039", "extra": "dropped",
        "product_i18n": {"title": "Polo Shirt"}, "sell_price": 3950, "discount_amount": 2450.97,
        "currency": "BDT", "has_website_stock": True, "has_store_stock": False,
    }
    result = compact_search_result(product)
    assert result["title"] == "Polo Shirt"
    assert result["slug"] == "polo-1"
    assert "extra" not in result
    assert result["discounted_price"] == 1499.03
    assert result["available_online"] is True


def test_compact_search_result_without_discount():
    result = compact_search_result({"id": 2, "title": " Polo ", "sell_price": 100, "discount_amount": 0})
    assert result["title"] == "Polo"
    assert "discounted_price" not in result


def test_compact_details_sums_variant_stock():
    product = {
        "id": 7, "slug": "panjabi",
        "product_variants": [
            {"id": 1, "stocks": [{"available_quantity": 2}, {"available_quantity": 3}],
             "pva": [{"title": "Size", "value": "M"}], "sell_price": 100},
            {"id": 2, "stocks": [], "sell_price": 100},
        ],
    }
    variants = compact_details(product)["variants"]
    assert variants[0]["online_stock"] == "5 in stock"
    assert variants[0]["options"] == {"Size": "M"}
    assert variants[1]["online_stock"] == "not tracked"
