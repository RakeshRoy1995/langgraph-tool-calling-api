const express = require("express");
const { Op } = require("sequelize");
const { sequelize, Product, ProductVariant } = require("../models");

const router = express.Router();

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const ALLOWED_STATUSES = ["active", "inactive", "archive", "all"];

const PRODUCT_ATTRIBUTES = [
  "id", "title", "product_code", "slug", "status",
  "product_type", "variant_type", "brand_id", "inventory_category_id",
  "min_price", "max_price", "discount_amount", "is_featured",
];

const VARIANT_ATTRIBUTES = [
  "id", "product_id", "title", "sku", "barcode", "barcode_2",
  "sell_price", "sell_price_aed", "sell_price_usd",
  "stock", "discount", "discount_type", "status",
];

// Escape LIKE wildcards so user input is matched literally.
function escapeLike(value) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function parseNonNegativeInt(value, fallback) {
  if (value === undefined) return fallback;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : null;
}

// GET /products/search?q=polo&status=active&limit=20&offset=0
// Matches product title, product_code and slug, plus variant sku / barcode / barcode_2.
// Returns products with their (non-deleted) variants.
router.get("/search", async (req, res, next) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const status = typeof req.query.status === "string" ? req.query.status : "active";
  const limit = parseNonNegativeInt(req.query.limit, DEFAULT_LIMIT);
  const offset = parseNonNegativeInt(req.query.offset, 0);

  if (q.length < 2) {
    return res.status(400).json({ error: "Query parameter 'q' must be at least 2 characters." });
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ error: `'status' must be one of: ${ALLOWED_STATUSES.join(", ")}.` });
  }
  if (limit === null || limit < 1 || limit > MAX_LIMIT) {
    return res.status(400).json({ error: `'limit' must be an integer from 1 to ${MAX_LIMIT}.` });
  }
  if (offset === null) {
    return res.status(400).json({ error: "'offset' must be a non-negative integer." });
  }

  const escaped = escapeLike(q);
  console.log("🚀 ~ escaped:", escaped , req.query)

  // Values go into raw SQL fragments below, so they must be escaped.
  const containsSql = sequelize.escape(`%${escaped}%`);
  const exactSql = sequelize.escape(q);
  const prefixSql = sequelize.escape(`${escaped}%`);

  // "Product" is the alias Sequelize gives the products table in this query.
  const variantContains = sequelize.literal(`EXISTS (
    SELECT 1 FROM public.product_variants v
    WHERE v.product_id = "Product".id AND v.deleted_at IS NULL
      AND (v.sku ILIKE ${containsSql} OR v.barcode ILIKE ${containsSql} OR v.barcode_2 ILIKE ${containsSql})
  )`);

  // Exact code/barcode hits first, then title prefix matches, then the rest.
  const rank = sequelize.literal(`CASE
    WHEN "Product".product_code = ${exactSql} OR EXISTS (
      SELECT 1 FROM public.product_variants v
      WHERE v.product_id = "Product".id AND v.deleted_at IS NULL
        AND (lower(v.sku) = lower(${exactSql}) OR v.barcode = ${exactSql} OR v.barcode_2 = ${exactSql})
    ) THEN 0
    WHEN "Product".title ILIKE ${prefixSql} THEN 1
    ELSE 2
  END`);

  const where = {
    [Op.or]: [
      { title: { [Op.iLike]: `%${escaped}%` } },
      { product_code: { [Op.iLike]: `%${escaped}%` } },
      { slug: { [Op.iLike]: `%${escaped}%` } },
      variantContains,
    ],
  };
  if (status !== "all") where.status = status;

  try {
    const { count, rows } = await Product.findAndCountAll({
      attributes: PRODUCT_ATTRIBUTES,
      where,
      include: [
        {
          model: ProductVariant,
          as: "variants",
          attributes: VARIANT_ATTRIBUTES,
          separate: true, // own query, so limit/offset apply to products only
          order: [["sequence", "ASC"], ["id", "ASC"]],
        },
      ],
      order: [[rank, "ASC"], ["title", "ASC"], ["id", "ASC"]],
      limit,
      offset,
      distinct: true,
    });

    res.json({
      query: q,
      status,
      total: count,
      limit,
      offset,
      results: rows.map((row) => row.toJSON()),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
