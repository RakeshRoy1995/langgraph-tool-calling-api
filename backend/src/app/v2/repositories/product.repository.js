
const { QueryTypes, Op, literal, Sequelize, where } = require('sequelize');
const ModelService = require('../services/common/model.service');
const db = require('../../models');
const HelperService = require('../services/common/helper.service');
const NotFoundError = require('../core/errors/NotFound');

const promotionInclude = (currencyCode, appId) => {
    return {
        model: db.ProductPromotionSetting,
        as: 'promotion_details',
        where: {
            currency_code: currencyCode
        },
        order: [['created_at', 'DESC']],
        required: false,

        attributes: [
            'id', 'product_id', 'promotion_setting_id', 'created_at'
        ],

        include: [
            {
                model: db.PromotionSetting,
                as: 'promotion_settings',
                where: {
                    status: 'active',
                    currency_code: currencyCode,
                    applicable_for: {
                        [Op.in]: ['all', 'web']
                    },
                    promotion_type: 'product',
                    start_date: {
                        [Op.or]: [
                            { [Op.lte]: literal('NOW()') },
                            { [Op.is]: null }
                        ]
                    },
                    end_date: {
                        [Op.or]: [
                            { [Op.gte]: literal('NOW()') },
                            { [Op.is]: null }
                        ]
                    }
                },
                attributes: [
                    'discount_type', 'amount_type', 'discount_amount', 'min_purchase_amount', 'max_discount_amount', 'currency_code', 'currency_id'
                ],
                include: [
                    {
                        model: db.Website,
                        as: 'websites',
                        where: {
                            id: appId
                        },
                        attributes: [],
                        through: {
                            attributes: []
                        },
                        required: true
                    }
                ],
                required: false
            }
        ]
    };
};

const ProductRepository = {
    /**
     * get all products
     * @param {*} req 
     * .
     * @returns 
     */
    all: async (req) => {
        let include = [];
        let where = {};
        let where2 = {};
        const q = req.query.q;
        const language_code = req['accept-language']
        // let minPrice = req.query.min_price?parseInt(req.query.min_price):0;
        // let maxPrice = req.query.max_price?parseInt(req.query.max_price):0;

        let minPrice = req.query.min_price || 0;
        let maxPrice = req.query.max_price;
        const colorIds = req.query.colors && req.query.colors.split(',').map(Number);
        const attributeIds = req.query.attributes && req.query.attributes.split(',').map(Number);

        const reqCategoryIds = req.query.categories && req.query.categories.split(',').map(Number);
        if (req.query.order === 'min_price' || req.query.order === 'max_price') req.query.order = 'price';

        const appId = req.appId;
        const currencyCode = req.currencyCode;

        let queryOptions = await ModelService.getQueryOptions(db.Product, req);
        const { mergedLocations,
            mergedWarehouses,
            defaultLocationValues,
             } = await HelperService.getWarehouseLocation(appId);

        if (!mergedLocations.length || !mergedWarehouses.length) {
            return null;
        }

        const priceAttributeMap = {
            AED: {
                sell_price: 'pv.sell_price_aed',
                price_qury: 'AND pv.sell_price_aed > 0',
                currency: 'AED'
            },
            USD: {
                sell_price: 'pv.sell_price_usd',
                price_qury: 'AND pv.sell_price_usd > 0',
                currency: 'USD'
            },
            BDT: {
                sell_price: 'pv.sell_price',
                price_qury: 'AND pv.sell_price > 0',
                currency: 'BDT'
            },
            default: {
                sell_price: 'p.min_price',
                currency: 'BDT'
            }
        };

        const variantAttributeMap = {
            AED: {
                sell_price: '"product_variants"."sell_price_aed"',
                cost_price: '"product_variants"."cost_price_aed"',
                sell_price_col: 'sell_price_aed'
            },
            USD: {
                sell_price: '"product_variants"."sell_price_usd"',
                cost_price: '"product_variants"."cost_price_usd"',
                sell_price_col: 'sell_price_usd'
            },
            default: {
                sell_price: '"product_variants"."sell_price"',
                cost_price: '"product_variants"."cost_price"',
                sell_price_col: 'sell_price'
            }
        };

        where = {
            status: 'active'
        }

        if (minPrice && maxPrice) {
            where2 = {
                [variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].sell_price_col : variantAttributeMap.default.sell_price_col]: {
                    [Op.between]: [minPrice, maxPrice]
                }
            }
        }

        const physicalWarehouse = await db.Warehouse.findAll({
            include: {
                model: db.Website,
                as: 'websites',
                attributes: ['id', 'title'],
                required: true,
                where: {
                    id: appId
                }
            },
            attributes: ['id'],
            where: { status: 'active', is_store: true },
            raw: true,
            order: [['id', 'asc']]
        });

        let physicalWarehouseIds = [];
        if (physicalWarehouse && physicalWarehouse.length > 0) physicalWarehouseIds = physicalWarehouse.map(physicalWarehouse => physicalWarehouse.id)

        const baseQuery = `WITH subquery_result AS (
                                SELECT
                                    pcs.product_id,
                                    pcs.sequence,
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price} AS sell_price,
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price} AS min_price,
                                    SUM ( CASE WHEN s.available_quantity < 0 THEN 0 ELSE s.available_quantity END ) as total_stock,
                                     -- has website stock
                                    CASE
                                        WHEN SUM(
                                            CASE 
                                                WHEN s.available_quantity > 0
                                                    AND s.warehouse_id IN (${mergedWarehouses})
                                                    -- For Stock Source Rules
                                                    AND (
                                                        s.location_id = ${defaultLocationValues}
                                                        OR
                                                        s.location_id = ANY (
                                                            string_to_array(
                                                                COALESCE(wp.secondary_sale_locations, ''),
                                                                ','
                                                            )::INT[]
                                                        )
                                                    )
                                                    -- End of Stock Source Rules
                                                    AND s.deleted_at IS NULL
                                                THEN s.available_quantity 
                                                ELSE 0 
                                            END
                                        ) > 0 THEN TRUE
                                        ELSE FALSE
                                    END AS has_website_stock,
                                     -- has store stock (physical warehouses)
                                    ${physicalWarehouseIds.length > 0 ? `
                                    CASE
                                        WHEN SUM(
                                            CASE 
                                                WHEN s.available_quantity > 0
                                                    AND s.warehouse_id IN (${physicalWarehouseIds})
                                                    AND s.location_id = w.sale_location_id
                                                    AND s.deleted_at IS NULL
                                                THEN s.available_quantity
                                                ELSE 0 
                                            END
                                        ) > 0 THEN TRUE
                                        ELSE FALSE
                                    END AS has_store_stock,
                                    ` : 'FALSE AS has_store_stock,'}
                                     -- total color variants (correlated subquery so it can't fan out the stocks join below)
                                        (
                                            (
                                                SELECT COUNT(DISTINCT pcv.id)
                                                FROM product_color_variants pcv
                                                INNER JOIN products p2 ON pcv.product_color_variant_id = p2.id
                                                    AND p2.deleted_at IS NULL
                                                    AND p2.status = 'active'
                                                INNER JOIN website_products wp2 ON wp2.product_id = p2.id
                                                    AND wp2.deleted_at IS NULL
                                                    AND wp2.website_id = ${appId}
                                                WHERE pcv.product_id = pcs.product_id
                                                    AND pcv.deleted_at IS NULL
                                            ) + 1
                                        )::INTEGER AS total_color_variant,
                                     -- has stock
                                    CASE
                                        WHEN SUM ( CASE WHEN (s.available_quantity > 0 AND s.warehouse_id IN (${mergedWarehouses}) AND s.location_id IN(${mergedLocations})) THEN s.available_quantity END ) > 0 THEN 1 
                                        ${physicalWarehouseIds.length > 0 ? `WHEN SUM ( CASE
                                            WHEN (s.available_quantity > 0 AND s.warehouse_id IN (${physicalWarehouseIds})) AND s.location_id=w.sale_location_id THEN
                                                s.available_quantity END) > 0 THEN 2` : ''}
                                        ${physicalWarehouseIds.length > 0 ? ` WHEN SUM ( CASE WHEN (s.available_quantity < 0 OR s.available_quantity IS NULL OR s.available_quantity = 0 AND s.warehouse_id IN (${physicalWarehouseIds})) THEN 0 END ) = 0 THEN 3` : ''}
                                        ELSE 4
                                END AS has_stock
                                FROM
                                    products p
                                    INNER JOIN product_category_sequences pcs ON pcs.product_id = p.id
                                        AND pcs.deleted_at IS NULL
                                    INNER JOIN website_products wp ON wp.product_id = p.id
                                        AND wp.deleted_at IS NULL
                                    INNER JOIN product_variants pv ON pv.product_id = p.id
                                        AND pv.status = 'active'
                                        AND pv.deleted_at IS NULL
                                    ${colorIds ? 'INNER JOIN product_tags pt ON pt.product_id = p.id' : ''}
                                    ${colorIds ? 'INNER JOIN tags t ON t.id = pt.tag_id' : ''}
                                    LEFT JOIN stocks s ON s.product_variant_id = pv.id
                                            AND s.deleted_at IS NULL
                                    LEFT JOIN warehouses w on s.warehouse_id = w.id
                                        AND w.deleted_at IS NULL
                                    ${attributeIds ? 'INNER JOIN product_variant_attribute_values pvav ON pvav.product_variant_id = pv.id' : ''}
                                WHERE
                                    p.status = 'active'
                                    ${q ? `AND (${HelperService.buildKeywordSearchCondition(q, ['p.product_code', 'p.title', 'p.slug'])})` : ''}
                                    AND wp.website_id = ${appId}
                                    AND wp.deleted_at IS NULL
                                    ${(minPrice === 0 || minPrice > 0) && maxPrice ? `AND ${priceAttributeMap[currencyCode].sell_price} BETWEEN ${minPrice} AND ${maxPrice}` : ''}
                                    ${colorIds ? `AND pt.tag_id IN (${colorIds.join(',')}) AND t.is_filter IS TRUE AND t.status = 'active' AND t.type = 'color'` : ''}
                                    ${attributeIds ? `AND pvav.attribute_value_id IN (${attributeIds.join(',')})` : ''}
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].price_qury : ''}
                                    ${reqCategoryIds ? `AND pcs.category_id IN (${reqCategoryIds.join(',')})` : ''}
                                GROUP BY
                                    pcs.product_id,
                                    pcs.sequence,
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price},
                                    sell_price
                            ),
                            ranked_result AS (
                                SELECT
                                    product_id,
                                    sequence,
                                    has_stock,
                                    sell_price,
                                    has_website_stock,
                                    has_store_stock,
                                    total_color_variant,
                                    min_price,
                                    total_stock,
                                    COUNT(*) OVER () AS total_record,
                                    ROW_NUMBER() OVER (
                                        PARTITION BY product_id 
                                    ) AS rn
                                FROM subquery_result
                            ),
                            unique_count AS (
                                SELECT COUNT(DISTINCT product_id) AS total_unique_products
                                FROM ranked_result
                                WHERE rn = 1
                            )
                            SELECT
                                product_id,
                                sequence,
                                total_record,
                                min_price,
                                total_stock,
                                sell_price,
                                has_website_stock,
                                has_store_stock,
                                total_color_variant,
                                (SELECT total_unique_products FROM unique_count) AS total_unique_products,
                                ROW_NUMBER() OVER (
                                    ORDER BY has_stock ASC, ${req.query.direction ? `min_price ${req.query.direction}` : 'sequence ASC'}
                                ) AS for_order
                            FROM ranked_result
                            WHERE rn = 1
                            ORDER BY for_order ASC
                            LIMIT ${queryOptions.limit ?? 20}
                            OFFSET ${queryOptions.offset ?? 0};`;

        const response = await db.sequelize.query(baseQuery);
        const total_product = response && response[0].length > 0 ? Number(response[0][0].total_unique_products) : 0;

        const ids = response[0]?.map(val => val.product_id) || [];

        let variantAttribute = [
            'id',
            'product_id',
            [literal(variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].sell_price : variantAttributeMap.default.sell_price), 'sell_price'],
            // [literal(variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].cost_price : variantAttributeMap.default.cost_price), 'cost_price'],
        ];

        if (physicalWarehouseIds.length > 0) {
            variantAttribute = [
                ...variantAttribute,
            ]
        }

        where = {
            id: { [Op.in]: ids }
        }

        include = [
            {
                model: db.ProductI18n,
                as: 'product_i18n',
                attributes: ['title','slug','meta_title','meta_description'],
                where: {
                    language_code: language_code
                },
                required: false,
            },
            {
                ...promotionInclude(currencyCode, appId),
            },
            {
                model: db.ProductAttachmentDetails,
                as: 'attach_details',
                attributes: ['id', 'sequence'],
                required: false,
                include: [
                    {
                        model: db.ProductAttachmentDetailsAttachment,
                        as: 'prod_attach',
                        attributes: ['id', 'sequence'],
                        include: [
                            {
                                model: db.Attachment,
                                as: 'attachment',
                                attributes: ['id', 'original_name', 'path', 'type',
                                    [
                                        Sequelize.fn(
                                            'CONCAT',
                                            process.env.ATTACHMENT_BASE_URL,
                                            Sequelize.fn(
                                                'COALESCE',
                                                Sequelize.col('attach_details.prod_attach.attachment.directory'),
                                                ''
                                            ),
                                            '/',
                                            Sequelize.col('attach_details.prod_attach.attachment.path')
                                        ),
                                        'image_url'
                                    ],
                                ],
                                include: {
                                    model: db.AttachmentResize,
                                    as: 'resize',
                                    required: false,
                                    attributes: ['id', 'width', 'height',
                                        [
                                            Sequelize.fn(
                                                'CONCAT',
                                                process.env.ATTACHMENT_BASE_URL,
                                                Sequelize.fn(
                                                    'COALESCE',
                                                    Sequelize.col('attach_details.prod_attach.attachment.resize.directory'),
                                                    ''
                                                ),
                                                '/',
                                                Sequelize.col('attach_details.prod_attach.attachment.resize.path')
                                            ),
                                            'image_url'
                                        ],
                                    ],
                                    where: {
                                        width: 600,
                                        mime_type: {
                                            [Op.in]: ['image/webp', 'image/jpeg', 'image/jpg']
                                        }
                                    }
                                }
                            },
                        ]
                    }
                ]
            },
            {
                model: db.Tag,
                as: 'tags',
                attributes: ['title', 'styles'],
                where: {
                    status: 'active',
                    type: 'product',
                    is_filter: false
                },
                through: { attributes: [], where: { deleted_at: null } },
                required: false,
                include: [
                    {
                        model: db.TagI18n,
                        as: 'tag_i18n',
                        attributes: ['title'],
                        where: {
                            language_code: language_code
                        },
                        required: false
                    }
                ]
            }
        ]

        let queryOptions2 = {};
        queryOptions2.attributes = ['id', 'title',  'product_code', 'slug',
            // [
            //     literal(`(
            //         SELECT pv.sell_price
            //         FROM product_variants AS pv
            //         WHERE pv.product_id = "Product"."id" AND pv.status = 'active'
            //         ORDER BY pv.sequence ASC
            //         LIMIT 1
            //     )`),
            //     'sell_price'
            // ],
            // [
            //     literal(`(
            //         SELECT CASE 
            //             WHEN SUM(s.available_quantity) > 0 THEN TRUE 
            //                 ELSE FALSE 
            //             END
            //         FROM product_variants AS pv
            //         JOIN stocks AS s ON s.product_variant_id = pv.id
            //         WHERE pv.product_id = "Product"."id"
            //         AND pv.status = 'active'
            //         AND s.location_id IN (${mergedLocations.join(',')})
            //         AND s.warehouse_id IN (${mergedWarehouses.join(',')})
            //     )`),
            //     'has_website_stock'
            // ],
            // [
            //     literal(`(
            //         SELECT CAST(COUNT(*) + 1 AS INTEGER)
            //         FROM product_color_variants AS pcv
            //         WHERE pcv.product_id = "Product"."id" AND pcv.deleted_at IS NULL
            //     )`),
            //     'total_color_variant'
            // ]
        ];


        queryOptions2.where = {
            id: { [Op.in]: ids },
        };
        queryOptions2.include = include;

        let order2 = [
            [{ model: db.ProductAttachmentDetails, as: 'attach_details' }, { model: db.ProductAttachmentDetailsAttachment, as: 'prod_attach' }, 'sequence', 'ASC'],
        ];


        queryOptions2.order = order2;

        let products = await db.Product.findAll(queryOptions2);

        const reorderedProductList = response[0].map(order => {
            const product =  products.find(product => product?.id == order?.product_id);
            if(product) {
                product.setDataValue('has_website_stock', order?.has_website_stock);
                product.setDataValue('has_store_stock', order?.has_store_stock);
                product.setDataValue('total_color_variant', order?.total_color_variant);
                product.setDataValue('sell_price', order?.sell_price);
            }
            return product;
        }).filter(Boolean);

        if (total_product === 0) throw new NotFoundError('PRODUCT_PRODUCT_NOT_FOUND');

        return {
            count: total_product,
            rows: HelperService.productModifier(reorderedProductList ?? [], currencyCode)
        };
    },
    allCategoriesBySearchQuery: async (req) => {
        const q = req.query.q;
        const language_code = req['accept-language'];

        let minPrice = req.query.min_price || 0;
        let maxPrice = req.query.max_price;
        const colorIds = req.query.colors && req.query.colors.split(',').map(Number);
        const attributeIds = req.query.attributes && req.query.attributes.split(',').map(Number);

        const reqCategoryIds = req.query.categories && req.query.categories.split(',').map(Number);
        if (req.query.order === 'min_price' || req.query.order === 'max_price') req.query.order = 'price';

        const appId = req.appId;
        const currencyCode = req.currencyCode;

        let queryOptions = await ModelService.getQueryOptions(db.Product, req);
        const { mergedLocations, mergedWarehouses } = await HelperService.getWarehouseLocation(appId);

        if (!mergedLocations.length || !mergedWarehouses.length) {
            return null;
        }

        const priceAttributeMap = {
            AED: {
                sell_price: 'pv.sell_price_aed',
                price_qury: 'AND pv.sell_price_aed > 0',
                currency: 'AED'
            },
            USD: {
                sell_price: 'pv.sell_price_usd',
                price_qury: 'AND pv.sell_price_usd > 0',
                currency: 'USD'
            },
            default: {
                sell_price: 'p.min_price',
                currency: 'BDT'
            }
        };

        const physicalWarehouse = await db.Warehouse.findAll({
            include: {
                model: db.Website,
                as: 'websites',
                attributes: ['id', 'title'],
                required: true,
                where: {
                    id: appId
                }
            },
            attributes: ['id'],
            where: { status: 'active', is_store: true },
            raw: true,
            order: [['id', 'asc']]
        });

        let physicalWarehouseIds = [];
        if (physicalWarehouse && physicalWarehouse.length > 0) physicalWarehouseIds = physicalWarehouse.map(physicalWarehouse => physicalWarehouse.id)

        const baseQuery = `WITH subquery_result AS (
                                SELECT
                                    pcs.product_id,
                                    pcs.category_id,
                                    pcs.sequence,
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price} AS min_price,
                                    SUM ( CASE WHEN s.available_quantity < 0 THEN 0 ELSE s.available_quantity END ) as total_stock,
                                    CASE
                                        WHEN SUM ( CASE WHEN (s.available_quantity > 0 AND s.warehouse_id IN (${mergedWarehouses}) AND s.location_id IN(${mergedLocations})) THEN s.available_quantity END ) > 0 THEN 1 
                                        ${physicalWarehouseIds.length > 0 ? `WHEN SUM ( CASE
                                            WHEN (s.available_quantity > 0 AND s.warehouse_id IN (${physicalWarehouseIds})) AND s.location_id=w.sale_location_id THEN
                                                s.available_quantity END) > 0 THEN 2` : ''}
                                        ${physicalWarehouseIds.length > 0 ? ` WHEN SUM ( CASE WHEN (s.available_quantity < 0 OR s.available_quantity IS NULL OR s.available_quantity = 0 AND s.warehouse_id IN (${physicalWarehouseIds})) THEN 0 END ) = 0 THEN 3` : ''}
                                        ELSE 4
                                END AS has_stock
                                FROM
                                    products p
                                    INNER JOIN product_category_sequences pcs ON pcs.product_id = p.id
                                        AND pcs.deleted_at IS NULL
                                    INNER JOIN website_products wp ON wp.product_id = p.id
                                        AND wp.deleted_at IS NULL
                                    INNER JOIN product_variants pv ON pv.product_id = p.id
                                        AND pv.status = 'active'
                                        AND pv.deleted_at IS NULL
                                    ${colorIds ? 'INNER JOIN product_tags pt ON pt.product_id = p.id' : ''}
                                    LEFT JOIN stocks s ON s.product_variant_id = pv.id
                                            AND s.deleted_at IS NULL
                                    LEFT JOIN warehouses w on s.warehouse_id = w.id
                                        AND w.deleted_at IS NULL
                                    ${attributeIds ? 'INNER JOIN product_variant_attribute_values pvav ON pvav.product_variant_id = pv.id' : ''}
                                WHERE
                                    (p.product_code ILIKE '%${q}%' OR p.title ILIKE '%${q}%' OR p.slug ILIKE '%${q}%')
                                    AND p.status = 'active'
                                    AND wp.website_id = ${appId}
                                    ${(minPrice === 0 || minPrice > 0) && maxPrice ? `AND pv.sell_price BETWEEN ${minPrice} AND ${maxPrice}` : ''}
                                    ${colorIds ? `AND pt.tag_id IN (${colorIds.join(',')})` : ''}
                                    ${attributeIds ? `AND pvav.attribute_value_id IN (${attributeIds.join(',')})` : ''}
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].price_qury : ''}
                                    ${reqCategoryIds ? `AND pcs.category_id IN (${reqCategoryIds.join(',')})` : ''} 
                                GROUP BY
                                    pcs.product_id,
                                    pcs.category_id,
                                    pcs.sequence,
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price},
                                    sell_price
                            ),
                            ranked_result AS (
                                SELECT
                                    product_id,
                                    category_id,
                                    sequence,
                                    has_stock,
                                    min_price,
                                    total_stock,
                                    COUNT(*) OVER () AS total_record,
                                    ROW_NUMBER() OVER (
                                        PARTITION BY product_id 
                                    ) AS rn
                                FROM subquery_result
                            ),
                            unique_count AS (
                                SELECT COUNT(DISTINCT product_id) AS total_unique_products
                                FROM ranked_result
                                WHERE rn = 1
                            )
                            SELECT
                                product_id,
                                category_id,
                                sequence,
                                total_record,
                                min_price,
                                total_stock,
                                (SELECT total_unique_products FROM unique_count) AS total_unique_products,
                                ROW_NUMBER() OVER (
                                    ORDER BY has_stock ASC, ${req.query.direction ? `min_price ${req.query.direction}` : 'sequence ASC'}
                                ) AS for_order
                            FROM ranked_result
                            WHERE rn = 1
                            ORDER BY for_order ASC
                            LIMIT ${queryOptions.limit ?? 20}
                            OFFSET ${queryOptions.offset ?? 0};`;
                        
        const response = await db.sequelize.query(baseQuery);
        const category_ids = response[0]?.map(val => val.category_id) || [];
        const categories = await db.Category.findAll({
            attributes: ['id', 'title', 'slug', 'parent_id'],
            where: {
                parent_id: {
                    [Op.in]: category_ids
                }

            },
            include: [
                {
                    model: db.CategoryI18n,
                    as: 'category_i18n',
                    attributes: ['title'],
                    where: {
                        language_code: language_code
                    },
                    required: false,
                }
            ]
        });

        return categories;
    },
    /** 
     * get products by category-slug
     * @param {*} req 
     * @returns 
     */
    getAllProductsByCategory: async (req) => {
        const languageCode = req['accept-language'];
        let include = [];
        const appId = req.appId;
        const currencyCode = req.currencyCode;
        // Get Category Slug
        const categorySlug = req.params.category_slug;
        const category = await db.Category.findOne({
            where: {
                slug: categorySlug,
                status: 'active',
                website_id: appId
            }

        });
        if (!category) throw new NotFoundError('PRODUCT_PRODUCT_NOT_FOUND_IN_THIS_CATEGORY');
        
        // Get All Query Params
        const q = req.query.q ? req.query.q.replace(/['"]/g, '') : false;
        let minPrice = req.query.min_price ? parseFloat(req.query.min_price) : 0;
        let maxPrice = req.query.max_price ? parseFloat(req.query.max_price) : null;

        const colorIds = req.query.colors && req.query.colors.split(',').map(Number);
        const attributeIds = req.query.attributes && req.query.attributes.split(',').map(Number);
        const queryCategoryIds = req.query.categories ? req.query.categories.split(',').map(Number) : [];
        let direction = req.query.direction;
        const order = req.query.order;
        if (!order || order !== 'price') {
            direction = undefined;
        }

        const categoryIds = queryCategoryIds.length > 0 ? queryCategoryIds : [category.id];
        // Build Query Options
        let queryOptions = await ModelService.getQueryOptions(db.Product, req);

        const { mergedLocations,
            mergedWarehouses,
            defaultLocationValues,
            additionalLocationValues,
            defaultWarehouseValues,
            additionalWarehouseValues,
            additionalWebsiteSaleRule } = await HelperService.getWarehouseLocation(appId);

        const physicalWarehouse = await db.Warehouse.findAll({
            include: {
                model: db.Website,
                as: 'websites',
                attributes: ['id', 'title'],
                required: true,
                where: {
                    id: appId
                }
            },
            attributes: ['id', 'sale_location_id'],
            where: { status: 'active', is_store: true },
            raw: true,
            order: [['id', 'asc']]
        });

        let physicalWarehouseIds = [];
        if (physicalWarehouse && physicalWarehouse.length > 0) physicalWarehouseIds = physicalWarehouse.map(physicalWarehouse => physicalWarehouse.id);
        // (warehouse_id, sale_location_id) pairs — exact store-stock match, replaces the dropped
        // `warehouses` join's `s.location_id = w.sale_location_id`. Row-value IN keeps each store's
        // stock scoped to its OWN sale location (IN-all-locations would miscount cross-store rows).
        const storeStockPairs = (physicalWarehouse && physicalWarehouse.length > 0)
            ? physicalWarehouse.map(w => `(${w.id},${w.sale_location_id})`).join(',')
            : '';
        if (!mergedLocations.length || !mergedWarehouses.length) {
            return null;
        }

        const variantPrice = {
            BDT: 'sell_price',
            AED: 'sell_price_aed',
            USD: 'sell_price_usd'
        }

        const priceAttributeMap = {
            AED: {
                sell_price: 'pv.sell_price_aed',
                price_qury: 'AND pv.sell_price_aed > 0',
                currency: 'AED'
            },
            USD: {
                sell_price: 'pv.sell_price_usd',
                price_qury: 'AND pv.sell_price_usd > 0',
                currency: 'USD'
            },
            default: {
                sell_price: 'p.min_price',
                currency: 'BDT'
            }
        };

        const variantAttributeMap = {
            AED: {
                sell_price: '"product_variants"."sell_price_aed"',
                cost_price: '"product_variants"."cost_price_aed"',
                sell_price_col: 'sell_price_aed'
            },
            USD: {
                sell_price: '"product_variants"."sell_price_usd"',
                cost_price: '"product_variants"."cost_price_usd"',
                sell_price_col: 'sell_price_usd'
            },
            default: {
                sell_price: '"product_variants"."sell_price"',
                cost_price: '"product_variants"."cost_price"',
                sell_price_col: 'sell_price'
            }
        };

        let where2 = {};
        if (minPrice && maxPrice) {
            where2 = {
                [variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].sell_price_col : variantAttributeMap.default.sell_price_col]: {
                    [Op.between]: [minPrice, maxPrice]
                }
            }
        }        

        const baseQuery = `WITH subquery_result AS (
            SELECT
                pcs.product_id,
                pcs.sequence,
                ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price} AS sell_price,
                ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price} AS min_price,
                 -- has website stock
                CASE
                    WHEN SUM(
                        CASE 
                            WHEN s.available_quantity > 0
                                AND s.warehouse_id IN (${mergedWarehouses})
                                -- For Stock Source Rules
                                AND (
                                    s.location_id = ${defaultLocationValues}
                                    OR
                                    s.location_id = ANY (
                                        string_to_array(
                                            COALESCE(wp.secondary_sale_locations, ''),
                                            ','
                                        )::INT[]
                                    )
                                )
                                -- End of Stock Source Rules
                                AND s.deleted_at IS NULL
                            THEN s.available_quantity 
                            ELSE 0 
                        END
                    ) > 0 THEN TRUE
                    ELSE FALSE
                END AS has_website_stock,
                 -- has store stock (physical warehouses)
                ${physicalWarehouseIds.length > 0 ? `
                CASE
                    WHEN SUM(
                        CASE
                            WHEN s.available_quantity > 0
                                AND (s.warehouse_id, s.location_id) IN (${storeStockPairs})
                                AND s.deleted_at IS NULL
                            THEN s.available_quantity
                            ELSE 0
                        END
                    ) > 0 THEN TRUE
                    ELSE FALSE
                END AS has_store_stock,
                ` : 'FALSE AS has_store_stock,'}
                 -- total color variants (correlated subquery so it can't fan out the stocks join below)
                (
                    (
                        SELECT COUNT(DISTINCT pcv.id)
                        FROM product_color_variants pcv
                        INNER JOIN products p2 ON pcv.product_color_variant_id = p2.id
                            AND p2.deleted_at IS NULL
                            AND p2.status = 'active'
                        INNER JOIN website_products wp2 ON wp2.product_id = p2.id
                            AND wp2.deleted_at IS NULL
                            AND wp2.website_id = ${appId}
                        WHERE pcv.product_id = pcs.product_id
                            AND pcv.deleted_at IS NULL
                    ) + 1
                )::INTEGER AS total_color_variant,
                    
                CASE
                        WHEN SUM ( 
                            CASE WHEN (s.available_quantity > 0 AND s.warehouse_id IN (${mergedWarehouses}) AND 
                            (
                                    s.location_id = ${defaultLocationValues}
                                    -- s.location_id = wp.primary_sale_location
                                    OR
                                    s.location_id = ANY (
                                        string_to_array(
                                            COALESCE(wp.secondary_sale_locations, ''),
                                            ','
                                        )::INT[]
                                    )
                                )) AND s.deleted_at IS NULL THEN s.available_quantity END ) > 0 THEN 1 
                        ${physicalWarehouseIds.length > 0 ? `WHEN SUM ( CASE
                            WHEN s.available_quantity > 0 AND (s.warehouse_id, s.location_id) IN (${storeStockPairs}) AND s.deleted_at IS NULL THEN
                                s.available_quantity END) > 0 THEN 2 `: ''}
                        ${physicalWarehouseIds.length > 0 ? `WHEN SUM ( CASE WHEN (s.available_quantity < 0 OR s.available_quantity IS NULL OR s.available_quantity = 0 AND s.warehouse_id IN (${physicalWarehouseIds})) AND s.deleted_at IS NULL THEN 0 END ) = 0 THEN 3` : ''}
                        ELSE 4
                END AS has_stock
            FROM
                products p
                INNER JOIN product_category_sequences pcs ON pcs.product_id = p.id
                    AND pcs.deleted_at IS NULL
                INNER JOIN website_products as wp ON wp.product_id = p.id
                    AND wp.deleted_at IS NULL
                INNER JOIN product_variants pv ON pv.product_id = p.id
                    AND pv.status = 'active'
                    AND pv.deleted_at IS NULL
                ${colorIds ? 'INNER JOIN product_tags pt ON pt.product_id = p.id' : ''}
                ${colorIds ? 'INNER JOIN tags t ON t.id = pt.tag_id' : ''}
                LEFT JOIN stocks s ON s.product_variant_id = pv.id
                ${attributeIds ? 'INNER JOIN product_variant_attribute_values pvav ON pvav.product_variant_id = pv.id' : ''}
            WHERE
                pcs.category_id IN (${categoryIds.join(',')})
                AND p.status = 'active'
                AND wp.website_id = ${appId}
                AND wp.deleted_at IS NULL
                AND p.deleted_at IS NULL
                AND s.deleted_at IS NULL
                ${((minPrice === 0 || minPrice > 0) && maxPrice) ? `AND pv.${variantPrice[currencyCode]} BETWEEN ${minPrice} AND ${maxPrice}` : ''}
                ${q ? `AND (${HelperService.buildKeywordSearchCondition(q, ['p.product_code', 'p.title', 'p.slug'])})` : ''}
                ${colorIds ? `AND pt.tag_id IN (${colorIds.join(',')}) AND t.is_filter IS TRUE AND t.status = 'active' AND t.type = 'color'` : ''}
                ${attributeIds ? `AND pvav.attribute_value_id IN (${attributeIds.join(',')})` : ''}
                ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].price_qury : ''}
            GROUP BY
                pcs.product_id, pcs.sequence, ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price}
        ),
        ranked_result AS (
            SELECT
                product_id,
                sequence,
                has_stock,
                min_price,
                sell_price,
                has_website_stock,
                has_store_stock,
                total_color_variant,
                COUNT(*) OVER () AS total_record
            FROM subquery_result
        )
        SELECT
            product_id,
            sequence,
            total_record,
            min_price,
            sell_price,
            has_website_stock,
            has_store_stock,
            total_color_variant,
            ROW_NUMBER() OVER (ORDER BY has_stock ASC, ${direction ? `min_price ${direction}` : 'sequence ASC'}) as for_order 
        FROM ranked_result
        ORDER BY for_order ASC
        LIMIT ${queryOptions.limit ?? 20}
        OFFSET ${queryOptions?.offset ?? 0}`;

        let variantAttribute = [
            'id',
            'product_id',
            [literal(variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].sell_price : variantAttributeMap.default.sell_price), 'sell_price'],
        ];

        if (physicalWarehouseIds.length > 0) {
            variantAttribute = [
                ...variantAttribute,
            ]
        }

        const response = await db.sequelize.query(baseQuery);
        const ids = response[0]?.map(val => val.product_id) || [];

        // prod_attach limit — configurable per category type via env.
        // Sale categories and other categories each have their own enable flag + limit value.
        const attachLimitEnable = category.is_sale
            ? process.env.PRODUCT_LIST_SALE_ATTACH_LIMIT_ENABLE === 'true'
            : process.env.PRODUCT_LIST_ATTACH_LIMIT_ENABLE === 'true';
        const attachLimitValue = category.is_sale
            ? parseInt(process.env.PRODUCT_LIST_SALE_ATTACH_LIMIT, 10)
            : parseInt(process.env.PRODUCT_LIST_ATTACH_LIMIT, 10);
        const prodAttachLimit = attachLimitEnable && !isNaN(attachLimitValue) ? attachLimitValue : undefined;

        include = [
            {
                model: db.ProductI18n,
                as: 'product_i18n',
                attributes: ['title','slug','meta_title','meta_description'],
                where: {
                    language_code: languageCode
                },
                required: false,
            },
            {
                model: db.Tag,
                as: 'tags',
                attributes: ['title', 'styles'],
                where: {
                    type: 'product',
                    status: 'active',
                    is_filter: false
                },
                through: { attributes: [], where: { deleted_at: null } },
                required: false,
                include: {
                    model: db.TagI18n,
                    as: 'tag_i18n',
                    attributes: ['title'],
                    where: {
                        language_code: languageCode
                    },
                    required: false
                }
            },
            {
                model: db.Website,
                as: 'websites',
                required: true,
                attributes: [],
                where: {
                    id: appId
                }
            },
            {
                ...promotionInclude(currencyCode, appId),
            },
            {
                model: db.ProductAttachmentDetails,
                as: 'attach_details',
                attributes: ['id', 'sequence'],
                required: false,
                separate: true,
                order: [['sequence', 'ASC']],
                include: [
                    {
                        model: db.ProductAttachmentDetailsAttachment,
                        as: 'prod_attach',
                        attributes: ['id', 'sequence', 'attachment_id'],
                        separate: true,
                        ...(prodAttachLimit !== undefined ? { limit: prodAttachLimit } : {}),
                        order: [['sequence', 'ASC']],
                        include: [
                            {
                                model: db.Attachment,
                                as: 'attachment',
                                // attributes: ['id', 'original_name', 'path', 'type',
                                attributes: ['id',
                                    // [
                                    //     Sequelize.fn(
                                    //         'CONCAT',
                                    //         process.env.ATTACHMENT_BASE_URL,
                                    //         Sequelize.fn(
                                    //             'COALESCE',
                                    //             Sequelize.col('prod_attach.attachment.directory'),
                                    //             ''
                                    //         ),
                                    //         '/',
                                    //         Sequelize.col('prod_attach.attachment.path')
                                    //     ),
                                    //     'image_url'
                                    // ],
                                ],
                                include: {
                                    model: db.AttachmentResize,
                                    as: 'resize',
                                    required: false,
                                    // attributes: ['id', 'width', 'height',
                                    attributes: ['id',
                                        [
                                            Sequelize.fn(
                                                'CONCAT',
                                                process.env.ATTACHMENT_BASE_URL,
                                                Sequelize.fn(
                                                    'COALESCE',
                                                    Sequelize.col('attachment.resize.directory'),
                                                    ''
                                                ),
                                                '/',
                                                Sequelize.col('attachment.resize.path')
                                            ),
                                            'image_url'
                                        ],
                                    ],
                                    where: {
                                        width: 600,
                                        mime_type: 'image/webp'
                                    }
                                }
                            },
                        ]
                    }
                ]
            },
        ];

        if (category.is_sale) {
            include = [
                ...include,
                {
                    model: db.ProductVariant,
                    as: 'product_variants',
                    attributes: variantAttribute,
                    required: true,
                    where: {
                        status: 'active',
                        [variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].sell_price_col : variantAttributeMap.default.sell_price_col]: {
                            [Op.gt]: 0
                        },
                        ...where2
                    },
                    include: [
                        {
                            model: db.Stock,
                            as: 'stocks',
                            attributes: ['available_quantity'],
                            where: {
                                warehouse_id: { [Op.in]: mergedWarehouses },
                                [Op.or]: [
                                    {
                                        location_id: {
                                            [Op.in]: defaultLocationValues
                                        }
                                    },
                                    literal(`
                                        "product_variants->stocks"."location_id" = ANY(
                                        COALESCE(
                                            string_to_array(
                                                NULLIF(
                                                    "websites->website_products"."secondary_sale_locations",
                                                    ''
                                                ),
                                                ','
                                                )::int[],
                                                ARRAY[]::int[]
                                            )
                                        )
                                    `)
                                ]
                            },
                            required: false
                        },
                        attributeIds ? {
                            model: db.ProductVariantAttributeValue,
                            as: 'pva',
                            attributes: ['id'],
                            required: true,
                            where: {
                                attribute_value_id: { [Op.in]: attributeIds }
                            },
                            include: [
                                {
                                    model: db.Attribute,
                                    as: 'attribute',
                                    attributes: ['id', 'title'],
                                    required: false,
                                    include: [
                                        {
                                            model: db.AttributeI18n,
                                            as: 'attribute_i18n',
                                            attributes: ['title'],
                                            required: false
                                        }
                                    ]
                                },
                                {
                                    model: db.AttributeValue,
                                    as: 'attribute_value',
                                    attributes: ['id', 'value'],
                                    required: false,
                                    include: [
                                        {
                                            model: db.AttributeValueI18n,
                                            as: 'attr_value_i18n',
                                            attributes: ['value'],
                                            required: false
                                        }
                                    ]
                                }
                            ]
                        } : {
                            model: db.ProductVariantAttributeValue,
                            as: 'pva',
                            attributes: ['id'],
                            required: false,
                            include: [
                                {
                                    model: db.Attribute,
                                    as: 'attribute',
                                    attributes: ['id', 'title'],
                                    required: false,
                                    include: [
                                        {
                                            model: db.AttributeI18n,
                                            as: 'attribute_i18n',
                                            attributes: ['title'],
                                            required: false
                                        }
                                    ]
                                },
                                {
                                    model: db.AttributeValue,
                                    as: 'attribute_value',
                                    attributes: ['id', 'value'],
                                    required: false,
                                    include: [
                                        {
                                            model: db.AttributeValueI18n,
                                            as: 'attr_value_i18n',
                                            attributes: ['value'],
                                            required: false
                                        }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        }

        let queryOptions2 = {};
        queryOptions2.attributes = ['id', 'title',  'product_code', 'slug'];

        queryOptions2.where = {
            id: { [Op.in]: ids },
        };
        queryOptions2.include = include;

        let order2 = [];

        if (category.is_sale) {
            order2 = [
                ...order2,
                [{ model: db.ProductVariant, as: 'product_variants' }, 'sequence', 'ASC']
            ]
        }

        queryOptions2.order = order2;

        let totalRecord = 0;
        let products = await db.Product.findAll(queryOptions2);

        const reorderedProductList = response[0].map(order => {
            if (order?.total_record) {
                totalRecord = Number(order.total_record);
            }
            const product = products.find(product => product?.id == order?.product_id);
            if (product) {
                product.setDataValue('has_website_stock', order?.has_website_stock);
                product.setDataValue('has_store_stock', order?.has_store_stock);
                product.setDataValue('total_color_variant', order?.total_color_variant);
                product.setDataValue('sell_price', order?.sell_price);
            }
            return product;
        }).filter(Boolean);
        const modifiedProduct = HelperService.productModifier(reorderedProductList, currencyCode);
        if (totalRecord === 0) throw new NotFoundError('PRODUCT_PRODUCT_NOT_FOUND_IN_THIS_CATEGORY');
        return {
            count: modifiedProduct.length > 0 ? totalRecord : 0,
            rows: modifiedProduct,
            meta: {
                meta_title: category.meta_title,
                meta_description: category.meta_description,
                meta_tags: category.meta_tags
            }
        };
    },

    /**
     * get one product by product-slug
     * @param {*} req 
     * @returns 
     */
    getBySlug: async (slug, req = {}) => {
        const appId = req.appId;
        const appCode = req.appCode
        const currencyCode = req.currencyCode;
        const languageCode = req['accept-language'];

        let include = [];
        let where = {};
        let queryOptions = {};

        const { 
            mergedLocations,
            mergedWarehouses,
            defaultLocationValues,
            additionalLocationValues,
            defaultWarehouseValues,
            additionalWarehouseValues,
            additionalWebsiteSaleRule
        } = await HelperService.getWarehouseLocation(appId);
        
        const website = await db.Website.findOne({
            where: { slug: appCode },
            attributes: ['id', 'slug', 'is_vat_applicable', 'vat_based_on', 'vat_config_type'],
            raw: true
        });

        if (!mergedLocations.length || !mergedWarehouses.length) {
            return null;
        }

        const physicalWarehouse = await db.Warehouse.findAll({
            attributes: ['id'],
            where: { currency_code: currencyCode, status: 'active', is_store: true },
            raw: true,
            order: [['id', 'asc']]
        });
        let physicalWarehouseIds = [];
        if (physicalWarehouse && physicalWarehouse.length > 0) physicalWarehouseIds = physicalWarehouse.map(physicalWarehouse => physicalWarehouse.id);

        const priceAttributeMap = {
            AED: {
                sell_price: 'pv.sell_price_aed',
                price_qury: 'AND pv.sell_price_aed > 0',
                currency: 'AED'
            },
            USD: {
                sell_price: 'pv.sell_price_usd',
                price_qury: 'AND pv.sell_price_usd > 0',
                currency: 'USD'
            },
            default: {
                sell_price: 'pv.sell_price',
                currency: 'BDT'
            }
        };

        // The product_variants include used to be `required: true` (an INNER JOIN), so a
        // product with no active, priced variant in this currency produced no row and 404'd.
        // The include has moved to getVariantsBySlug, so that guard has to be stated
        // explicitly here -- without it ~22% of the catalogue would start returning 200 on
        // the AED/USD storefronts. See the plan (§7.1) and getVariantsBySlug.
        const priceColExists = priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price;
        where = {
            status: 'active',
            slug: slug,
            id: {
                [Op.in]: literal(`(
                    SELECT pv.product_id
                    FROM product_variants AS pv
                    WHERE pv.product_id = "Product"."id"
                      AND pv.status = 'active'
                      AND pv.deleted_at IS NULL
                      AND ${priceColExists} > 0
                )`)
            }
        }

        let productAttribute = ['id', 'title', 'slug', 'description', 'details', 'product_code', 'product_type', 'variant_type', 'meta_title', 'meta_tags', 'meta_description', 'vat_applicable_for','variant_options',
            [
                literal(`(
                    SELECT ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price}
                    FROM product_variants AS pv
                    WHERE pv.product_id = "Product"."id" AND pv.status = 'active'
                    ORDER BY pv.sequence ASC
                    LIMIT 1
                )`),
                'sell_price'
            ],
            // Cheapest / dearest sellable variant IN THE REQUEST'S CURRENCY. products.min_price
            // is NOT used: it is a single BDT-only column and matches the AED minimum on 0 of
            // 3807 products and the USD minimum on 0 of 3800. See the plan (§2.1).
            [
                literal(`(
                    SELECT MIN(${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price})
                    FROM product_variants AS pv
                    WHERE pv.product_id = "Product"."id"
                      AND pv.status = 'active'
                      AND pv.deleted_at IS NULL
                      AND ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price} > 0
                )`),
                'min_price'
            ],
            [
                literal(`(
                    SELECT MAX(${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price})
                    FROM product_variants AS pv
                    WHERE pv.product_id = "Product"."id"
                      AND pv.status = 'active'
                      AND pv.deleted_at IS NULL
                      AND ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price} > 0
                )`),
                'max_price'
            ],
            [
                literal(`(
                    SELECT CAST(COUNT(*) + 1 AS INTEGER)
                    FROM product_color_variants AS pcv
                    WHERE pcv.product_id = "Product"."id" AND pcv.deleted_at IS NULL
                )`),
                'total_color_variant'
            ],
            [
                literal(`(
                    SELECT CASE 
                        WHEN SUM(s.available_quantity) > 0 THEN TRUE 
                            ELSE FALSE 
                        END
                    FROM product_variants AS pv
                    JOIN stocks AS s ON s.product_variant_id = pv.id
                    LEFT JOIN website_products AS wp ON wp.product_id = "Product"."id" AND wp.website_id = ${appId} AND wp.deleted_at IS NULL
                    WHERE pv.product_id = "Product"."id"
                    AND pv.status = 'active'
                    AND s.warehouse_id IN (${mergedWarehouses.join(',')})
                    -- AND s.location_id IN (${mergedLocations.join(',')})
                    AND (
                        s.location_id = ${defaultLocationValues}
                        OR
                        s.location_id = ANY (
                            string_to_array(
                                COALESCE(wp.secondary_sale_locations, ''),
                                ','
                            )::INT[]
                        )
                    )
                )`),
                'has_website_stock'
            ],
        ];
        if (physicalWarehouseIds.length > 0) {
            // The per-variant `store_stock` literal moved to getVariantsBySlug with the
            // rest of the variant block; only the product-level rollup stays here.
            productAttribute = [
                ...productAttribute,
                [
                    literal(`(
                        SELECT CASE 
                        WHEN CAST(COALESCE(SUM(
                            CASE 
                                WHEN s.available_quantity > 0 
                                    AND s.location_id = w.sale_location_id 
                                    AND s.warehouse_id IN (${physicalWarehouseIds.join(',')}) 
                                THEN s.available_quantity 
                                ELSE 0
                            END
                        ), 0) AS INTEGER) > 0
                        THEN TRUE 
                        ELSE FALSE 
                        END
                        FROM product_variants AS pv
                        LEFT JOIN stocks AS s ON s.product_variant_id = pv.id AND s.deleted_at IS NULL
                        LEFT JOIN warehouses AS w ON w.id = s.warehouse_id
                        WHERE pv.product_id = "Product"."id"
                    )`),
                    'has_store_stock'
                ]
            ]
        }

        include = [
            {
                model: db.Website,
                as: 'websites',
                required: true,
                attributes: ['title', 'slug'],
                through: {
                    attributes: []
                },
                where: {
                    id: {
                        [Op.in]: [appId]
                    }
                }
            },
            {
                model: db.Tag,
                as: 'tags',
                attributes: ['title', 'styles'],
                where: {
                    type: 'product',
                    status: 'active',
                    is_filter: false
                },
                through: { attributes: [], where: { deleted_at: null } },
                required: false,
                // belongsToMany cannot use separate; low cardinality, kept as a join.
                include: {
                    model: db.TagI18n,
                    as: 'tag_i18n',
                    attributes: ['title'],
                    where: {
                        language_code: languageCode
                    },
                    required: false
                }
            },
            {
                model: db.ProductStyleColors,
                as: 'productStyleColor',
                attributes: ['title'],
                required: false,
                include: {
                    model: db.ProductStyleColorI18n,
                    as: 'psc_i18n',
                    required: false,
                    where: { language_code: languageCode },
                    attributes: ['title', 'description']
                }
            },
            {
                model: db.ProductSpecifications,
                as: 'productSpecifications',
                attributes: ['id', 'details', 'sequence'],
                required: false,
                separate: true, // own query; ordering moved here from top-level order
                order: [['sequence', 'ASC']],
                include: [
                    {
                        model: db.Specification,
                        as: 'specifications',
                        attributes: ['id', 'title'],
                        where: { status: 'active' },
                        required: false,
                        include: {
                            model: db.SpecificationI18n,
                            as: 'spec_i18n',
                            where: { language_code: languageCode },
                            required: false,
                            attributes: ['title']
                        }
                    },
                    {
                        model: db.ProductSpecI18n,
                        as: 'prod_spec_i18n',
                        required: false,
                        where: { language_code: languageCode },
                        attributes: ['details']
                    }
                ]
            },
            // {
            //     ...promotionInclude(currencyCode, appId),
            // },
            {
                model: db.ProductAttachmentDetails,
                as: 'attach_details',
                attributes: ['id', 'sequence'],
                required: false,
                separate: true, // own query; image ordering moved here from top-level order
                order: [[{ model: db.ProductAttachmentDetailsAttachment, as: 'prod_attach' }, 'sequence', 'ASC']],
                include: [
                    {
                        model: db.ProductAttachmentDetailsAttachment,
                        as: 'prod_attach',
                        attributes: ['id', 'sequence'],
                        include: [
                            {
                                model: db.Attachment,
                                as: 'attachment',
                                attributes: ['id', 'original_name', 'path', 'type',
                                    [
                                        Sequelize.fn(
                                            'CONCAT',
                                            process.env.ATTACHMENT_BASE_URL,
                                            Sequelize.fn(
                                                'COALESCE',
                                                Sequelize.col('prod_attach.attachment.directory'),
                                                ''
                                            ),
                                            '/',
                                            Sequelize.col('prod_attach.attachment.path')
                                        ),
                                        'image_url'
                                    ],
                                ],
                                include: {
                                    model: db.AttachmentResize,
                                    as: 'resize',
                                    required: false,
                                    attributes: ['id', 'path', 'width', 'height',
                                        [
                                            Sequelize.fn(
                                                'CONCAT',
                                                process.env.ATTACHMENT_BASE_URL,
                                                Sequelize.fn(
                                                    'COALESCE',
                                                    Sequelize.col('prod_attach.attachment.resize.directory'),
                                                    ''
                                                ),
                                                '/',
                                                Sequelize.col('prod_attach.attachment.resize.path')
                                            ),
                                            'image_url'
                                        ],
                                    ],
                                    where: {
                                        mime_type: {
                                            [Op.in]: ['image/webp', 'image/jpeg', 'image/jpg']
                                        },
                                        width: 1024
                                    }
                                }
                            },
                        ]
                    }
                ]
            },
            {
                model: db.AdditionalInfo,
                as: 'additional_infos',
                required: false,
                attributes: ['id', 'value', 'sequence'],
                through: { attributes: [] },
                // belongsToMany cannot use separate; low cardinality, kept as a join.
                include: [
                    {
                        model: db.AdditionalInfoI18n,
                        as: 'i18n',
                        where: { language_code: languageCode },
                        required: false,
                        attributes: ['value']
                    },
                    {
                        model: db.Attachment,
                        as: 'attachment',
                        required: false,
                        attributes: ['id', 'original_name', 'path', 'type']
                    },
                ],
            },
            {
                model: db.ProductI18n,
                as: 'product_i18n',
                required: false,
                where: { language_code: languageCode },
                attributes: ['title', 'slug', 'description', 'description', 'details', 'meta_title', 'meta_tags', 'meta_description']
            },
            {
                model: db.Brand,
                as: 'brand',
                attributes: ['id', 'title', 'slug'],
                required: false,
            },
        ]

        if (website && website.vat_based_on === 'product' && website.is_vat_applicable) {
            include = [
                ...include,
                {
                    model: db.VatProduct,
                    as: 'vats',
                    attributes: ['id'],
                    required: false,
                    separate: true, // own query; ordering moved here from top-level order
                    order: [['created_at', 'DESC']],
                    include: [
                        {
                            model: db.VatConfig,
                            as: 'vat_configs',
                            required: false,
                            attributes: ['id', 'title', 'computation_type', 'currency_code', 'amount'],
                            where: { is_active: true, currency_code: currencyCode }
                        }
                    ],
                },
                {
                    model: db.InventoryCategory,
                    as: 'inventoryCategory',
                    attributes: ['id'],
                    required: false,
                    include: [
                        {
                            model: db.VatConfig,
                            as: 'vatInvCategories',
                            required: false,
                            attributes: ['id', 'title', 'computation_type', 'currency_code', 'amount'],
                            where: { is_active: true, currency_code: currencyCode },
                            through: {
                                where: {
                                    deleted_at: null
                                }
                            }
                        }
                    ],
                }
            ]
        } else if (website && website.vat_based_on === 'website' && website.is_vat_applicable) {
            include[0].include = [
                {
                    model: db.VatConfig,
                    as: 'vat',
                    attributes: ['id', 'title', 'computation_type', 'currency_code', 'amount'],
                    where: { is_active: true, currency_code: currencyCode },
                    required: false
                }
            ]
        }

        queryOptions.where = where;
        queryOptions.include = include;
        queryOptions.attributes = productAttribute;
        // product_variants has moved to getVariantsBySlug, so it no longer needs ordering
        // here. attach_details / productSpecifications / additional_infos / vats are
        // `separate: true`, so their ordering lives on each include (above), not here.
        queryOptions.order = [
            [{ model: db.AdditionalInfo, as: 'additional_infos' }, 'sequence', 'ASC'],
        ];
        const product = await db.Product.findOne(queryOptions);
        if (!product) throw new NotFoundError('PRODUCT_PRODUCT_NOT_FOUND');

        const promotion = await db.ProductPromotionSetting.findOne({
            where: {
                product_id: product.id,
                currency_code: currencyCode,
                is_latest: true
            },
            attributes: [
                'id',
                'product_id',
                'promotion_setting_id',
                'created_at'
            ],
            include: [
                {
                    model: db.PromotionSetting,
                    as: 'promotion_settings',
                    required: true,
                    where: {
                        status: 'active',
                        currency_code: currencyCode,
                        applicable_for: {
                            [Op.in]: ['all', 'web']
                        },
                        promotion_type: 'product',
                        start_date: {
                            [Op.or]: [
                                { [Op.lte]: literal('NOW()') },
                                { [Op.is]: null }
                            ]
                        },
                        end_date: {
                            [Op.or]: [
                                { [Op.gte]: literal('NOW()') },
                                { [Op.is]: null }
                            ]
                        }
                    },
                    attributes: [
                        'discount_type',
                        'amount_type',
                        'discount_amount',
                        'min_purchase_amount',
                        'max_discount_amount',
                        'currency_code',
                        'currency_id'
                    ],
                    include: [
                        {
                            model: db.Website,
                            as: 'websites',
                            where: {
                                id: appId
                            },
                            attributes: [],
                            through: {
                                attributes: []
                            },
                            required: true
                        }
                    ]
                }
            ]
        });

        const promotionDetails = promotion?.promotion_settings ?? null;

        const modProduct = HelperService.productModifier(product, currencyCode, website, promotionDetails)[0] ?? null;
        return { modProduct, website };
    },

    /**
     * Get one product's variant attributes + their real-time stock.
     *
     * Split out of getBySlug so the detail payload can stay cached while stock stays
     * live -- one response cannot have two TTLs. This route is HARD-EXCLUDED from the
     * response cache (response-cache.middleware.js NEVER_CACHE), so it runs on every PDP
     * view: keep the query lean, and do not add includes that the PDP does not need.
     *
     * The variant objects returned here are byte-identical to the ones getBySlug used to
     * emit -- this is a relocation, not a redesign.
     *
     * @param {*} slug
     * @param {*} req
     * @returns {{ modProduct: object, website: object }}
     */
    getVariantsBySlug: async (slug, req = {}) => {
        try{
            const appId = req.appId;
            const appCode = req.appCode;
            const currencyCode = req.currencyCode;
            // Used by the `pva` attribute_i18n / attr_value_i18n includes below, which filter
            // translations by language_code (the fix from 3fa09b4 "add language condition").
            const languageCode = req['accept-language'];

            const {
                mergedLocations,
                mergedWarehouses,
                defaultLocationValues
            } = await HelperService.getWarehouseLocation(appId);

            const website = await db.Website.findOne({
                where: { slug: appCode },
                attributes: ['id', 'slug', 'is_vat_applicable', 'vat_based_on', 'vat_config_type'],
                raw: true
            });

            if (!mergedLocations.length || !mergedWarehouses.length) {
                return { modProduct: null, website };
            }

            const physicalWarehouse = await db.Warehouse.findAll({
                attributes: ['id'],
                where: { currency_code: currencyCode, status: 'active', is_store: true },
                raw: true,
                order: [['id', 'asc']]
            });
            let physicalWarehouseIds = [];
            if (physicalWarehouse && physicalWarehouse.length > 0) physicalWarehouseIds = physicalWarehouse.map(physicalWarehouse => physicalWarehouse.id);

            const variantAttributeMap = {
                AED: {
                    sell_price: '"product_variants"."sell_price_aed"',
                    cost_price: '"product_variants"."cost_price_aed"',
                    sell_price_col: 'sell_price_aed'
                },
                USD: {
                    sell_price: '"product_variants"."sell_price_usd"',
                    cost_price: '"product_variants"."cost_price_usd"',
                    sell_price_col: 'sell_price_usd'
                },
                default: {
                    sell_price: '"product_variants"."sell_price"',
                    cost_price: '"product_variants"."cost_price"',
                    sell_price_col: 'sell_price'
                }
            };

            const priceAttributeMap = {
                AED: { sell_price: 'pv.sell_price_aed' },
                USD: { sell_price: 'pv.sell_price_usd' },
                default: { sell_price: 'pv.sell_price' }
            };
            const priceCol = priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price;

            // Same EXISTS guard as getBySlug: a product with no active, priced variant in this
            // currency must 404 on BOTH endpoints, never on just one. See the plan (§7.1).
            const where = {
                status: 'active',
                slug: slug,
                id: {
                    [Op.in]: literal(`(
                        SELECT pv.product_id
                        FROM product_variants AS pv
                        WHERE pv.product_id = "Product"."id"
                        AND pv.status = 'active'
                        AND pv.deleted_at IS NULL
                        AND ${priceCol} > 0
                    )`)
                }
            };

            let productAttribute = ['id', 'slug', 'variant_type', 'variant_options', 'vat_applicable_for',
                [
                    literal(`(
                        SELECT CASE 
                            WHEN SUM(s.available_quantity) > 0 THEN TRUE 
                                ELSE FALSE 
                            END
                        FROM product_variants AS pv
                        JOIN stocks AS s ON s.product_variant_id = pv.id
                        LEFT JOIN website_products AS wp ON wp.product_id = "Product"."id" AND wp.website_id = ${appId} AND wp.deleted_at IS NULL
                        WHERE pv.product_id = "Product"."id"
                        AND pv.status = 'active'
                        AND s.warehouse_id IN (${mergedWarehouses.join(',')})
                        AND (
                            s.location_id = ${defaultLocationValues}
                            OR
                            s.location_id = ANY (
                                string_to_array(
                                    COALESCE(wp.secondary_sale_locations, ''),
                                    ','
                                )::INT[]
                            )
                        )
                    )`),
                    'has_website_stock'
                ],
            ];

            let variantAttribute = [
                'id',
                'product_id',
                [literal(variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].sell_price : variantAttributeMap.default.sell_price), 'sell_price'],
            ];

            if (physicalWarehouseIds.length > 0) {
                variantAttribute = [
                    ...variantAttribute,
                    [literal(`(SELECT CASE WHEN CAST(COALESCE(SUM(CASE WHEN s.available_quantity > 0 AND s.warehouse_id IN (${physicalWarehouseIds}) THEN
                        s.available_quantity END), 0) as INTEGER) > 0 THEN true ELSE false END FROM "stocks"
                        as s LEFT JOIN "warehouses" as w ON "w"."id" = "s"."warehouse_id"
                        WHERE "s"."product_variant_id" = "product_variants"."id" AND s.location_id=w.sale_location_id AND "s"."deleted_at" is NULL AND "w"."deleted_at" is NULL)`), 'store_stock'],
                ],
                productAttribute = [
                    ...productAttribute,
                    [
                        literal(`(
                            SELECT CASE 
                            WHEN CAST(COALESCE(SUM(
                                CASE 
                                    WHEN s.available_quantity > 0 
                                        AND s.location_id = w.sale_location_id 
                                        AND s.warehouse_id IN (${physicalWarehouseIds.join(',')}) 
                                    THEN s.available_quantity 
                                    ELSE 0
                                END
                            ), 0) AS INTEGER) > 0
                            THEN TRUE 
                            ELSE FALSE 
                            END
                            FROM product_variants AS pv
                            LEFT JOIN stocks AS s ON s.product_variant_id = pv.id AND s.deleted_at IS NULL
                            LEFT JOIN warehouses AS w ON w.id = s.warehouse_id
                            WHERE pv.product_id = "Product"."id"
                        )`),
                        'has_store_stock'
                    ]
                ]
            }

            let include = [
                {
                    model: db.Website,
                    as: 'websites',
                    required: true,
                    attributes: ['title', 'slug'],
                    through: {
                        attributes: []
                    },
                    where: {
                        id: {
                            [Op.in]: [appId]
                        }
                    }
                },
                // {
                //     ...promotionInclude(currencyCode, appId),
                // },
                {
                    model: db.ProductVariant,
                    as: 'product_variants',
                    required: true,
                    where: {
                        status: 'active',
                        [variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].sell_price_col : variantAttributeMap.default.sell_price_col]: {
                            [Op.gt]: 0
                        }
                    },
                    attributes: variantAttribute,
                    include: [
                        {
                            model: db.Stock,
                            as: 'stocks',
                            attributes: ['available_quantity'],
                            where: {
                                warehouse_id: { [Op.in]: mergedWarehouses },
                                // location_id: { [Op.in]: mergedLocations },
                                [Op.or]: [
                                // Default locations
                                    {
                                        location_id: { [Op.in]: defaultLocationValues }
                                    },

                                    // Secondary sale locations (CSV → INT[])
                                    Sequelize.where(
                                        Sequelize.col('"product_variants->stocks".location_id'),
                                        {
                                            [Op.in]: Sequelize.literal(`(
                                            SELECT
                                                unnest(
                                                string_to_array(
                                                    COALESCE(wp.secondary_sale_locations, ''),
                                                    ','
                                                )::INT[]
                                                )
                                            FROM website_products wp
                                            WHERE
                                                wp.product_id = "product_variants"."product_id"
                                                AND wp.website_id = ${appId}
                                                AND wp.deleted_at IS NULL
                                            )`)
                                        }
                                    )
                                ]
                            },
                            required: false
                        },
                        {
                            model: db.ProductVariantAttributeValue,
                            as: 'pva',
                            attributes: ['id'],
                            separate: true, // own query — removes variant×attribute-value multiplier
                            include: [
                                {
                                    model: db.Attribute,
                                    as: 'attribute',
                                    attributes: ['title'],
                                    include: {
                                        model: db.AttributeI18n,
                                        as: 'attribute_i18n',
                                        required: false,
                                        attributes: ['title'],
                                        where: { language_code: languageCode }
                                    }
                                },
                                {
                                    model: db.AttributeValue,
                                    as: 'attribute_value',
                                    attributes: ['value'],
                                    include: {
                                        model: db.AttributeValueI18n,
                                        as: 'attr_value_i18n',
                                        required: false,
                                        attributes: ['value'],
                                        where: { language_code: languageCode }
                                    }
                                }
                            ]
                        }
                    ]
                },
            ];

            if (website && website.vat_based_on === 'product' && website.is_vat_applicable) {
                include = [
                    ...include,
                    {
                        model: db.VatProduct,
                        as: 'vats',
                        attributes: ['id'],
                        required: false,
                        separate: true,
                        order: [['created_at', 'DESC']],
                        include: [
                            {
                                model: db.VatConfig,
                                as: 'vat_configs',
                                required: false,
                                attributes: ['id', 'title', 'computation_type', 'currency_code', 'amount'],
                                where: { is_active: true, currency_code: currencyCode }
                            }
                        ],
                    },
                    {
                        model: db.InventoryCategory,
                        as: 'inventoryCategory',
                        attributes: ['id'],
                        required: false,
                        include: [
                            {
                                model: db.VatConfig,
                                as: 'vatInvCategories',
                                required: false,
                                attributes: ['id', 'title', 'computation_type', 'currency_code', 'amount'],
                                where: { is_active: true, currency_code: currencyCode },
                                through: {
                                    where: {
                                        deleted_at: null
                                    }
                                }
                            }
                        ],
                    }
                ]
            } else if (website && website.vat_based_on === 'website' && website.is_vat_applicable) {
                include[0].include = [
                    {
                        model: db.VatConfig,
                        as: 'vat',
                        attributes: ['id', 'title', 'computation_type', 'currency_code', 'amount'],
                        where: { is_active: true, currency_code: currencyCode },
                        required: false
                    }
                ]
            }

            const product = await db.Product.findOne({
                where,
                include,
                attributes: productAttribute,
                // product_variants is a JOIN here (it is the point of the endpoint), so its
                // ordering stays on the query. `pva` is `separate: true` and unordered, exactly
                // as it was in getBySlug.
                order: [
                    [{ model: db.ProductVariant, as: 'product_variants' }, 'sequence', 'ASC'],
                ]
            });
            if (!product) throw new NotFoundError('PRODUCT_PRODUCT_NOT_FOUND');

            const promotion = await db.ProductPromotionSetting.findOne({
                where: {
                    product_id: product.id,
                    currency_code: currencyCode,
                    is_latest: true
                },
                attributes: [
                    'id',
                    'product_id',
                    'promotion_setting_id',
                    'created_at'
                ],
                include: [
                    {
                        model: db.PromotionSetting,
                        as: 'promotion_settings',
                        required: true,
                        where: {
                            status: 'active',
                            currency_code: currencyCode,
                            applicable_for: {
                                [Op.in]: ['all', 'web']
                            },
                            promotion_type: 'product',
                            start_date: {
                                [Op.or]: [
                                    { [Op.lte]: literal('NOW()') },
                                    { [Op.is]: null }
                                ]
                            },
                            end_date: {
                                [Op.or]: [
                                    { [Op.gte]: literal('NOW()') },
                                    { [Op.is]: null }
                                ]
                            }
                        },
                        attributes: [
                            'discount_type',
                            'amount_type',
                            'discount_amount',
                            'min_purchase_amount',
                            'max_discount_amount',
                            'currency_code',
                            'currency_id'
                        ],
                        include: [
                            {
                                model: db.Website,
                                as: 'websites',
                                where: {
                                    id: appId
                                },
                                attributes: [],
                                through: {
                                    attributes: []
                                },
                                required: true
                            }
                        ]
                    }
                ]
            });

            const promotionDetails = promotion?.promotion_settings ?? null;

            const modProduct = HelperService.productModifier(product, currencyCode, website, promotionDetails)[0] ?? null;
            return { modProduct, website };
        }
        catch (error) {
            throw error;
        }

    },


    /**
     * Get Related Products
     * @param {*} req 
     * @returns 
     */
    relatedProducts: async (req) => {
        const languageCode = req['accept-language'];
        const relatedProductId = req.query.product_id;
        let relatedProductCategories = await db.ProductCategory.findOne({
            include: {
                model: db.Category,
                as: 'categories',
                where: { status: 'active' },
                attributes: []
            },
            where: { product_id: relatedProductId },
            attributes: ['category_id'],
            order: [['id', 'asc']],
        })
        const relatedProductCatId = relatedProductCategories?.category_id;

        const appId = req.appId;
        const currencyCode = req.currencyCode;

        let categoriesProducts = [];
        let connectingProducts = [];

        const { mergedLocations, mergedWarehouses } = await HelperService.getWarehouseLocation(appId);

        if (!mergedLocations.length || !mergedWarehouses.length) {
            return null;
        }

        const physicalWarehouse = await db.Warehouse.findAll({
            include: {
                model: db.Website,
                as: 'websites',
                attributes: ['id', 'title'],
                required: true,
                where: {
                    id: appId
                }
            },
            attributes: ['id'],
            where: { status: 'active', is_store: true },
            raw: true,
            order: [['id', 'asc']]
        });
        
        const inListOrFalse = (ids = []) => {
            if (!Array.isArray(ids) || ids.length === 0) return 'NULL'; // or return null
            return ids.join(',');
        };
        
        let physicalWarehouseIds = [];
        if (physicalWarehouse && physicalWarehouse.length > 0) physicalWarehouseIds = physicalWarehouse.map(physicalWarehouse => physicalWarehouse.id);

        const variantSellPrice = {
            AED: 'sell_price_aed',
            USD: 'sell_price_usd',
            BDT: 'sell_price',
            default: 'sell_price',
        };        

        // Categories Product
        if (relatedProductCatId) {
            categoriesProducts = await db.Product.findAll({
                subQuery: false,
                attributes: 
                ['id', 'product_type', 'title',  'product_code', 'slug',
                    [
                        literal(`(
                            SELECT pv.${variantSellPrice[currencyCode]}
                            FROM product_variants AS pv
                            WHERE pv.product_id = "Product"."id" AND pv.status = 'active'
                            ORDER BY pv.sequence ASC
                            LIMIT 1
                        )`),
                        'sell_price'
                    ],
                    [
                        literal(`(
                            SELECT CASE 
                                WHEN SUM(s.available_quantity) > 0 THEN TRUE 
                                    ELSE FALSE 
                                END
                            FROM product_variants AS pv
                            JOIN stocks AS s ON s.product_variant_id = pv.id
                            WHERE pv.product_id = "Product"."id"
                            AND pv.status = 'active'
                            AND s.location_id IN (${inListOrFalse(mergedLocations)})
                            AND s.warehouse_id IN (${inListOrFalse(mergedWarehouses)})
                        )`),
                        'has_website_stock'
                    ],
                    [
                        literal(`(
                            SELECT CAST(COUNT(*) + 1 AS INTEGER)
                            FROM product_color_variants AS pcv
                            WHERE pcv.product_id = "Product"."id" AND pcv.deleted_at IS NULL
                        )`),
                        'total_color_variant'
                    ],
                    [
                        literal(`(
                            SELECT CASE 
                            WHEN CAST(COALESCE(SUM(
                                CASE 
                                    WHEN s.available_quantity > 0 
                                        AND s.location_id = w.sale_location_id 
                                        AND s.warehouse_id IN (${inListOrFalse(physicalWarehouseIds)}) 
                                    THEN s.available_quantity 
                                    ELSE 0
                                END
                            ), 0) AS INTEGER) > 0
                            THEN TRUE 
                            ELSE FALSE 
                            END
                            FROM product_variants AS pv
                            LEFT JOIN stocks AS s ON s.product_variant_id = pv.id AND s.deleted_at IS NULL
                            LEFT JOIN warehouses AS w ON w.id = s.warehouse_id
                            WHERE pv.product_id = "Product"."id"
                        )`),
                        'has_store_stock'
                    ]

                ],
                where: {
                    status: 'active',
                    // id: { [Op.ne]: relatedProductId }
                },
                include: [
                    {
                        model: db.ProductI18n,
                        as: 'product_i18n',
                        attributes: ['title','slug','meta_title','meta_description'],
                        where: {
                            language_code: languageCode
                        },
                        required: false,
                    },
                    {
                        model: db.Tag,
                        as: 'tags',
                        attributes: ['title', 'styles'],
                        through: { attributes: [], where: { deleted_at: null } },
                        where: {
                            status: 'active',
                            is_filter: false,
                            type: 'product'
                        },
                        required: false,
                        include: {
                            model: db.TagI18n,
                            as: 'tag_i18n',
                            attributes: ['title'],
                            where: {
                                language_code: languageCode
                            },
                            required: false
                        }
                    },
                    {
                        model: db.Website,
                        as: 'websites',
                        required: true,
                        attributes: [],
                        where: {
                            id: {
                                [Op.in]: [appId]
                            }
                        }
                    },
                    {
                        model: db.ProductCategorySequence,
                        as: 'product_category_sequences',
                        attributes: ['id', 'sequence'],
                        where: { category_id: relatedProductCatId },
                        include: [
                            {
                                model: db.Category,
                                as: 'categories',
                                attributes: ['id', 'title', 'slug'],
                                status: 'active'
                            }
                        ]
                    },
                    {
                        model: db.ProductAttachmentDetails,
                        as: 'attach_details',
                        attributes: ['id', 'sequence'],
                        required: false,
                        include: [
                            {
                                model: db.ProductAttachmentDetailsAttachment,
                                as: 'prod_attach',
                                attributes: ['id', 'sequence'],
                                include: [
                                    {
                                        model: db.Attachment,
                                        as: 'attachment',
                                        attributes: ['id', 'original_name', 'path', 'type',
                                            [
                                                Sequelize.fn(
                                                    'CONCAT',
                                                    process.env.ATTACHMENT_BASE_URL,
                                                    Sequelize.fn(
                                                        'COALESCE',
                                                        Sequelize.col('attach_details.prod_attach.attachment.directory'),
                                                        ''
                                                    ),
                                                    '/',
                                                    Sequelize.col('attach_details.prod_attach.attachment.path')
                                                ),
                                                'image_url'
                                            ],
                                        ],
                                        include: {
                                            model: db.AttachmentResize,
                                            as: 'resize',
                                            required: false,
                                            attributes: ['id', 'width', 'height',
                                                [
                                                    Sequelize.fn(
                                                        'CONCAT',
                                                        process.env.ATTACHMENT_BASE_URL,
                                                        Sequelize.fn(
                                                            'COALESCE',
                                                            Sequelize.col('attach_details.prod_attach.attachment.resize.directory'),
                                                            ''
                                                        ),
                                                        '/',
                                                        Sequelize.col('attach_details.prod_attach.attachment.resize.path')
                                                    ),
                                                    'image_url'
                                                ],
                                            ],
                                            where: {
                                                width: 600,
                                                mime_type: 'image/webp'
                                            }
                                        }
                                    },
                                ]
                            }
                        ]
                    },
                    {
                        ...promotionInclude(currencyCode, appId)
                    }
                ],
                order: [
                    [{ model: db.ProductAttachmentDetails, as: 'attach_details' }, { model: db.ProductAttachmentDetailsAttachment, as: 'prod_attach' }, 'sequence', 'ASC'],
                    [literal('RANDOM()')],
                ],
                limit: 5
            });
        }

        // Related Products
        // if (relatedProductId) {
        const product = await db.Product.findOne({ where: { status: 'active' } });
        connectingProducts = product && await product.getConnectingProducts({
            subQuery: false,
            attributes: 
            ['id', 'product_type', 'title',  'product_code', 'slug',
                [
                    literal(`(
                        SELECT CASE 
                        WHEN CAST(COALESCE(SUM(
                            CASE 
                                WHEN s.available_quantity > 0 
                                    AND s.location_id = w.sale_location_id 
                                    AND s.warehouse_id IN (${inListOrFalse(physicalWarehouseIds)}) 
                                THEN s.available_quantity 
                                ELSE 0
                            END
                        ), 0) AS INTEGER) > 0
                        THEN TRUE 
                        ELSE FALSE 
                        END
                        FROM product_variants AS pv
                        LEFT JOIN stocks AS s ON s.product_variant_id = pv.id AND s.deleted_at IS NULL
                        LEFT JOIN warehouses AS w ON w.id = s.warehouse_id
                        WHERE pv.product_id = "Product"."id"
                    )`),
                    'has_store_stock'
                ],
                [
                    literal(`(
                        SELECT pv.${variantSellPrice[currencyCode]}
                        FROM product_variants AS pv
                        WHERE pv.product_id = "Product"."id" AND pv.status = 'active'
                        ORDER BY pv.sequence ASC
                        LIMIT 1
                    )`),
                    'sell_price'
                ],
                [
                    literal(`(
                        SELECT CASE 
                            WHEN SUM(s.available_quantity) > 0 THEN TRUE 
                                ELSE FALSE 
                            END
                        FROM product_variants AS pv
                        JOIN stocks AS s ON s.product_variant_id = pv.id
                        WHERE pv.product_id = "Product"."id"
                        AND pv.status = 'active'
                        AND s.location_id IN (${inListOrFalse(mergedLocations)})
                        AND s.warehouse_id IN (${inListOrFalse(mergedWarehouses)})
                    )`),
                    'has_website_stock'
                ],
                [
                    literal(`(
                        SELECT CAST(COUNT(*) + 1 AS INTEGER)
                        FROM product_color_variants AS pcv
                        WHERE pcv.product_id = "Product"."id" AND pcv.deleted_at IS NULL
                    )`),
                    'total_color_variant'
                ]
            ],
            include: [
                {
                    model: db.ProductI18n,
                    as: 'product_i18n',
                    attributes: ['title','slug','meta_title','meta_description'],
                    where: {
                        language_code: languageCode
                    },
                    required: false,
                },
                // {
                //     model: db.Product,
                //     as: 'connectingProducts',
                //     required: false,
                //     through: {
                //         attributes: []
                //     }
                // },
                {
                    model: db.ProductCategorySequence,
                    as: 'product_category_sequences',
                    attributes: ['id', 'sequence'],
                    include: [
                        {
                            model: db.Category,
                            as: 'categories',
                            attributes: ['id', 'title', 'slug'],
                            status: 'active'
                        }
                    ]
                },
                {
                    ...promotionInclude(currencyCode, appId)
                },
                {
                    model: db.ProductAttachmentDetails,
                    as: 'attach_details',
                    attributes: ['id', 'sequence'],
                    required: false,
                    include: [
                        {
                            model: db.ProductAttachmentDetailsAttachment,
                            as: 'prod_attach',
                            attributes: ['id', 'sequence'],
                            include: [
                                {
                                    model: db.Attachment,
                                    as: 'attachment',
                                    attributes: ['id', 'original_name', 'path', 'type']
                                },
                            ]
                        }
                    ]
                },

            ],
            order: [
                [{ model: db.ProductCategorySequence, as: 'product_category_sequences' }, 'sequence', 'ASC'],
                [{ model: db.ProductAttachmentDetails, as: 'attach_details' }, { model: db.ProductAttachmentDetailsAttachment, as: 'prod_attach' }, 'sequence', 'ASC']
            ],
            limit: 5
        });
        // }
        return {
            categoriesProducts: HelperService.productModifier(categoriesProducts, currencyCode),
            connectingProducts: HelperService.productModifier(connectingProducts, currencyCode)
        }
    },

    /**
     * Get Products Filter Options Without Category slug
     * @param {*} req 
     * @returns 
     */
    getProductFilterOptions: async (req) => {
        const productQ = req.query.q;

        const appId = req.appId;
        const currencyCode = req.currencyCode;

        // Default location and warehouse from admin settings
        const { mergedLocations, mergedWarehouses } = await HelperService.getWarehouseLocation(appId);

        if (!mergedLocations.length || !mergedWarehouses.length) {
            return null;
        }


        const categories = await db.Category.findAll({
            attributes: ['id', 'title', 'slug', 'parent_id'],
            order: [['sequence', 'asc']],
            where: {
                status: 'active'
            },
            include: [
                {
                    model: db.Product,
                    as: 'productsCategory',
                    attributes: [],
                    required: true,
                    where: {
                        status: 'active',
                        ...HelperService.buildKeywordSearchWhere(productQ, ['title', 'slug', 'product_code'])
                    },
                    include: [
                        {
                            model: db.Stock,
                            as: 'stocks',
                            required: true,
                            attributes: [],
                            where: {
                                location_id: { [Op.in]: mergedLocations },
                                warehouse_id: { [Op.in]: mergedWarehouses }
                            },
                        }
                    ]
                },
                {
                    model: db.Category,
                    as: 'categories',
                    required: true,
                    attributes: ['id', 'title', 'slug', 'parent_id'],
                    where: {
                        status: 'active'
                    }
                }
            ],
            distinct: true
        });

        const colors = await db.Tag.findAll({
            attributes: ['id', 'title'],
            order: [['sequence', 'asc']],
            where: {
                status: 'active'
            },
            include: [
                {
                    model: db.Product,
                    as: 'products',
                    where: {
                        status: 'active',
                        ...HelperService.buildKeywordSearchWhere(productQ, ['title', 'slug', 'product_code'])
                    },
                    required: true,
                    attributes: [],
                    include: [
                        {
                            model: db.Stock,
                            as: 'stocks',
                            required: true,
                            attributes: [],
                            where: {
                                location_id: { [Op.in]: mergedLocations },
                                warehouse_id: { [Op.in]: mergedWarehouses }
                            },
                        }
                    ]
                }
            ],
            distinct: true
        });

        const sizeAttributes = await db.AttributeValue.findAll({
            attributes: ['id', 'value'],
            order: [['sequence', 'asc']],
            include: [
                {
                    model: db.Attribute,
                    as: 'attribute',
                    required: true,
                    where: { title: 'SIZE' },
                    attributes: []
                },
                {
                    model: db.ProductVariant,
                    as: 'product_variants',
                    required: true,
                    through: {
                        attributes: []
                    },
                    attributes: [],
                    include: [
                        {
                            model: db.Stock,
                            required: true,
                            as: 'stocks',
                            attributes: [],
                            where: {
                                location_id: { [Op.in]: mergedLocations },
                                warehouse_id: { [Op.in]: mergedWarehouses }
                            },
                        }
                    ],
                }
            ]
        });

        return {
            categories: categories ? categories : [],
            colors: colors ? colors : [],
            attributes: sizeAttributes ? sizeAttributes : [],
            hasParent: false,
            hasChild: true
        };
    },

    /**
     * Get Product Filter Options By Category Slug
     * @param {*} req 
     * @returns 
     */
    

    getProductFilterOptionsByCategory: async (req) => {
        const categorySlug = req.query.category_slug;
        const q = req.query.q || null;
        let { min_price, max_price } = req.query;

        min_price = min_price ? parseFloat(min_price) : null;
        max_price = max_price ? parseFloat(max_price) : null;

        const appId = req.appId;
        const currencyCode = req.currencyCode;
        const languageCode = req['accept-language'];

        /* ----------------------------------------
        CATEGORY
        ---------------------------------------- */
        const category = categorySlug && await db.Category.findOne({
            attributes: ['id', 'status'],
            where: {
                slug: categorySlug,
                status: 'active',
                website_id: appId
            }
        });

        if (categorySlug && !category) return {
            min_price: null,
            max_price: null,
            colors: [],
            attributes: []
        };

        /* ----------------------------------------
        LOCATIONS / WAREHOUSES
        ---------------------------------------- */
        const { mergedLocations, mergedWarehouses, defaultLocationValues } =
            await HelperService.getWarehouseLocation(appId);

        if (!mergedLocations.length || !mergedWarehouses.length) return null;

        /* ----------------------------------------
        PRICE FIELD
        ---------------------------------------- */
        const priceFieldMap = {
            AED: 'sell_price_aed',
            USD: 'sell_price_usd',
            default: 'sell_price'
        };

        const priceField = priceFieldMap[currencyCode] || priceFieldMap.default;

        /* ----------------------------------------
        BASE CONDITIONS (NO PRICE)
        ---------------------------------------- */
        const baseConditions = [];

        if (category) baseConditions.push(`C.id = ${category.id}`);

        if (q) {
            baseConditions.push(
                `(${HelperService.buildKeywordSearchCondition(q, ['P.product_code', 'P.title', 'P.slug'])})`
            );
        }

        /* ----------------------------------------
        FINAL QUERY
        ---------------------------------------- */
        const query = `
            WITH base_products AS (
                SELECT DISTINCT P.id
                FROM products P
                INNER JOIN product_category_sequences pc
                    ON pc.product_id = P.id AND pc.deleted_at IS NULL
                INNER JOIN categories C
                    ON C.id = pc.category_id AND C.deleted_at IS NULL
                INNER JOIN product_variants pv
                    ON pv.product_id = P.id AND pv.deleted_at IS NULL
                INNER JOIN stocks s
                    ON s.product_variant_id = pv.id
                    AND s.deleted_at IS NULL
                    AND s.warehouse_id IN (:mergedWarehouses)
                INNER JOIN website_products AS wp ON P.ID = wp.product_id
                    AND wp.deleted_at IS NULL
                WHERE P.status = 'active'
                AND (s.location_id IN (:defaultLocationValues)
                    OR
                    s.location_id = ANY (
                        string_to_array(
                            COALESCE(wp.secondary_sale_locations, ''),
                            ','
                        )::INT[]
                    ))
                AND P.deleted_at IS NULL
                AND pv.${priceField} > 0
                ${baseConditions.length ? `AND ${baseConditions.join(' AND ')}` : ''}
            ),

            filtered_products AS (
                SELECT DISTINCT bp.id
                FROM base_products bp
                INNER JOIN product_variants pv
                    ON pv.product_id = bp.id AND pv.deleted_at IS NULL
                WHERE 1 = 1
                ${min_price ? `AND pv.${priceField} >= :min_price` : ''}
                ${max_price ? `AND pv.${priceField} <= :max_price` : ''}
            )

            SELECT
                /* CONSTANT PRICE RANGE */
                (
                    SELECT MIN(pv.${priceField})
                    FROM product_variants pv
                    INNER JOIN base_products bp ON bp.id = pv.product_id
                    WHERE pv.deleted_at IS NULL
                ) AS min_price,

                (
                    SELECT MAX(pv.${priceField})
                    FROM product_variants pv
                    INNER JOIN base_products bp ON bp.id = pv.product_id
                    WHERE pv.deleted_at IS NULL
                ) AS max_price,

                /* COLORS */
                COALESCE(
                    json_agg(
                        DISTINCT jsonb_build_object(
                            'id', t.id,
                            'title', t.title,
                            'tag_i18n',
                                CASE WHEN ti.id IS NOT NULL
                                    THEN jsonb_build_object('title', ti.title)
                                ELSE NULL END
                        )
                    ) FILTER (WHERE t.id IS NOT NULL),
                    '[]'
                ) AS colors,

                /* ATTRIBUTES */
                COALESCE(
                    json_agg(
                        DISTINCT jsonb_build_object(
                            'id', av.id,
                            'value', av.value,
                            'attr_value_i18n',
                                CASE WHEN avi.id IS NOT NULL
                                    THEN jsonb_build_object('value', avi.value)
                                ELSE NULL END
                        )
                    ) FILTER (WHERE av.status = 'active'),
                    '[]'
                ) AS attributes

            FROM products P
            INNER JOIN filtered_products fp
                ON fp.id = P.id
            INNER JOIN product_variants pv
                ON pv.product_id = P.id AND pv.deleted_at IS NULL
            LEFT JOIN product_variant_attribute_values pvav
                ON pvav.product_variant_id = pv.id AND pvav.deleted_at IS NULL
            LEFT JOIN attribute_values av
                ON av.id = pvav.attribute_value_id AND av.deleted_at IS NULL
            LEFT JOIN attribute_value_i18n avi
                ON avi.attribute_values_id = av.id
                AND avi.deleted_at IS NULL
                AND avi.language_code = :langCode

            LEFT JOIN product_tags pt
                ON pt.product_id = P.id AND pt.deleted_at IS NULL
            LEFT JOIN tags t
                ON t.id = pt.tag_id AND t.deleted_at IS NULL AND t.type = 'color' AND t.status = 'active' AND t.is_filter IS true
            LEFT JOIN tag_i18n ti
                ON ti.tag_id = t.id
                AND ti.deleted_at IS NULL
                AND ti.language_code = :langCode
        `;

        const [result] = await db.sequelize.query(query, {
            type: db.Sequelize.QueryTypes.SELECT,
            replacements: {
                q,
                min_price,
                max_price,
                defaultLocationValues,
                mergedWarehouses,
                langCode: languageCode
            }
        });

        return result || null;
        },


    /**
     * Get Bread Crumbs
     * @param {*} req 
     * @returns 
     */
    getBreadCrumbs: async (req) => {
        const appCode = req.appCode;
        const currencyCode = req.currencyCode;
        const languageCode = req['accept-language'].toLowerCase();
        const countryCode = req.countryCode.toLowerCase();
        const productSlug = req.params.product_slug;

        const breadcrumbMain = await db.ProductBreadcrumbCategories.findOne({
            attributes: ['category_id'],
            where: {
                '$products.slug$': productSlug,
                '$websites.slug$': appCode
            },
            include: [
                {
                    model: db.Product,
                    as: 'products',
                    attributes: [],
                    where: {
                        status: 'active'
                    },
                    required: true
                },
                {
                    model: db.Website,
                    as: 'websites',
                    attributes: [],
                    required: true
                }
            ]
        });

        if (!breadcrumbMain) return [];
        const categoryId = breadcrumbMain?.category_id;

        const breadCrumb = await db.Category.findOne({
            where: { status: 'active', id: categoryId },
            attributes: ['id', 'title', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'parent_id'],
            required: false,
            include: [
                {
                    model: db.Category,
                    as: 'category',
                    required: false,
                    attributes: ['id', 'title', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'parent_id'],
                    include: [
                        {
                            model: db.Category,
                            as: 'category',
                            required: false,
                            attributes: ['id', 'title', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'parent_id'],
                            include: [
                                {
                                    model: db.Category,
                                    attributes: ['id', 'title', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'parent_id'],
                                    as: 'category',
                                    required: false,
                                },
                                {
                                    model: db.CategoryI18n,
                                    as: 'i18n',
                                    attributes: ['title', 'description', 'slug', 'meta_title', 'meta_description', 'meta_tags'],
                                    where: { language_code: languageCode },
                                    required: false
                                }
                                
                            ]
                        },
                        {
                            model: db.CategoryI18n,
                            as: 'i18n',
                            attributes: ['title', 'description', 'slug', 'meta_title', 'meta_description', 'meta_tags'],
                            where: { language_code: languageCode },
                            required: false
                        }
                    ]
                    
                },
                {
                    model: db.CategoryI18n,
                    as: 'i18n',
                    attributes: ['title', 'description', 'slug', 'meta_title', 'meta_description', 'meta_tags'],
                    where: { language_code: languageCode },
                    required: false
                }
                
            ]
        });

        let modifiedBreadCrumb;
        if (breadCrumb) modifiedBreadCrumb = HelperService.generateBreadCrumb(breadCrumb, [], countryCode, languageCode);
        if (!modifiedBreadCrumb) return [];
        return modifiedBreadCrumb;
    },
    getStyleFit: async (req) => {
        const appCode = req.appCode;
        const currencyCode = req.currencyCode;
        const languageCode = req['accept-language'];
        const productSlug = req.params.product_slug;

        let queryOptions = {};

        let attributes = ['id', 'title', 'slug', 'product_code'];

        let where = {
            slug: productSlug,
            status: 'active'
        }

        let include = [
            {
                model: db.StyleFit,
                attributes: ['id', 'title', 'measurements', 'description'],
                as: 'style_fit',
                required: false,
                where: { status: 'active' },
                include: [
                    {
                        model: db.SizeGuide,
                        as: 'size_guide',
                        attributes: ['id', 'title'],
                        required: false,
                        where: { status: 'active' },
                        include: {
                            model: db.SizeGuideI18n,
                            as: 'size_guide_i18n',
                            required: false,
                            where: { language_code: languageCode },
                            attributes: ['id', 'title']
                        }
                    },
                    {
                        model: db.StyleFitI18n,
                        as: 'style_fit_i18n',
                        required: false,
                        where: { language_code: languageCode },
                        attributes: ['title', 'description']
                    }
                ]
            },
            {
                model: db.ProductCategory,
                as: 'product_categories',
                attributes: ['id'],
                required: false,
                include: [
                    {
                        model: db.Category,
                        as: 'categories',
                        attributes: ['id'],
                        required: false,
                        include: [
                            {
                                model: db.Website,
                                as: 'website',
                                attributes: [],
                                required: false,
                                where: { slug: appCode }
                            },
                            {
                                model: db.SizeGuide,
                                as: 'prod_size_guide',
                                required: false,
                                where: { status: 'active' },
                                attributes: ['id', 'title'],
                                include: [
                                    {
                                        model: db.StyleFit,
                                        as: 'style_fits',
                                        attributes: ['id', 'title', 'value', ['measurements', 'measur'], ['size_guide_id', 'size_g'], 'sequence', ['description', 'descri']],
                                        where: { status: 'active' },
                                        required: false,
                                        include: [
                                            {
                                                model: db.StyleFitI18n,
                                                as: 'i18n',
                                                attributes: [['title', 't'], ['description', 'd']],
                                                where: { language_code: languageCode },
                                                required: false,
                                            }
                                        ]
                                    },
                                    {
                                        model: db.SizeGuideI18n,
                                        as: 'i18n',
                                        attributes: ['title',],
                                        where: { status: 'active', language_code: languageCode },
                                        required: false,
                                    }
                                ]
                            }
                        ]
                    }
                ]
            },
        ];

        let order = [
            [
                { model: db.ProductCategory, as: 'product_categories' },
                { model: db.Category, as: 'categories' },
                { model: db.SizeGuide, as: 'prod_size_guide' },
                { model: db.StyleFit, as: 'style_fits' },
                'sequence', 'ASC'
            ],
        ];

        queryOptions.attributes = attributes;
        queryOptions.where = where;
        queryOptions.include = include;
        queryOptions.order = order;

        const product = await db.Product.findOne(queryOptions);
        if (!product) return {};
        // let styleFit;
        const sizeGuide = product?.product_categories?.find((product_category) => product_category?.categories?.prod_size_guide)?.categories?.prod_size_guide;
        if (!sizeGuide) {
            return {}
        }
        if (!product.style_fit) {
            return {
                ...sizeGuide.dataValues,
                id: sizeGuide?.dataValues.id,
                title: sizeGuide?.dataValues.title,
                measurements: sizeGuide?.dataValues?.style_fits[0]?.dataValues?.measur,
                style_fit: sizeGuide?.dataValues?.style_fits[0]?.dataValues ? {
                    title: sizeGuide?.dataValues?.style_fits[0]?.dataValues?.title ? sizeGuide?.dataValues?.style_fits[0]?.dataValues?.title : null,
                    description: sizeGuide?.dataValues?.style_fits[0]?.dataValues?.descri ? sizeGuide?.dataValues?.style_fits[0]?.dataValues?.descri : null,
                } : null,
                style_fit_i18n: sizeGuide?.dataValues?.style_fits[0]?.dataValues?.i18n?.dataValues ? {
                    title: sizeGuide?.dataValues?.style_fits[0]?.dataValues?.i18n?.dataValues?.t || null,
                    description: sizeGuide?.dataValues?.style_fits[0]?.dataValues?.i18n?.dataValues?.d || null
                } : null,
                size_guide_i18n: sizeGuide?.dataValues?.i18n?.title ? {
                    title: sizeGuide?.dataValues?.i18n?.title || null
                } : null,
            }
        } else {
            return {
                ...product?.style_fit?.dataValues,
                id: product?.style_fit?.size_guide?.id,
                title: product?.style_fit?.size_guide?.title,
                measurements: product?.style_fit?.measurements,
                style_fit: product?.style_fit ? {
                    title: product?.style_fit?.title ? product?.style_fit?.title : null,
                    description: product?.style_fit?.description ? product?.style_fit?.description : null,
                } : null,
                size_guide_i18n: product?.style_fit?.size_guide_i18n?.title ? {
                    title: product?.style_fit?.size_guide_i18n?.title || null
                } : null,
            }
            // delete styleFit?.description;
            // delete styleFit?.size_guide;
        }
        // return styleFit;
    },
    getAllSizeGuide: async (req) => {
        const language_code = req['accept-language']
        const appId = req.appId
        const setting = await db.SizeGuide.findAll({
            where: { status: 'active' },
            attributes: ['id', 'title', 'value'],
            include: [
                // Categories linked with SizeGuide
                {
                    model: db.Category,
                    as: 'categories',
                    attributes: ['id', 'title', 'slug', 'parent_id'],
                    where: { status: 'active' , website_id : appId },
                    required: true,
                    include: [
                        //  Category i18n
                        {
                        model: db.CategoryI18n,
                        as: 'i18n',
                        where: { language_code },
                        attributes: ['title'],
                        required: false
                        },

                        //  Parent Category (SELF JOIN)
                        {
                        model: db.Category,
                        where: { status: 'active' , website_id : appId  },
                        as: 'category', // MUST match belongsTo alias
                        attributes: ['id', 'title', 'slug', 'parent_id'],
                        required: false,
                        include: [
                            {
                            model: db.CategoryI18n,
                            as: 'i18n',
                            where: { language_code },
                            attributes: ['title'],
                            required: false
                            }
                        ]
                        }
                    ]
                    },

                // Style Fits
                {
                    model: db.StyleFit,
                    as: 'style_fits',
                    attributes: ['id', 'title', 'value', 'size_guide_id', 'measurements'],
                    
                },

                // SizeGuide i18n
                {
                    model: db.SizeGuideI18n,
                    as: 'i18n',
                    where: { language_code },
                    attributes: ['title', 'value'],
                    required: false
                }
            ],
            order: [
                ['sequence', 'asc'],
                [{ model: db.StyleFit, as: 'style_fits' }, 'sequence', 'asc']
            ]
        });
        

        const data =  ProductRepository.buildCategoryTreeWithSizeGuide(req,setting);

        return data;
    },


    buildCategoryTreeWithSizeGuide: async (req,data) => {
        const map = {};

        const guideIds= {}

        // Collect all categories + parents
        for (const guide of data) {
            for (const item of guide.categories) {
                if (!map[item.id]) {
                    map[item.id] = {
                        id: item.id,
                        title: item?.title,
                        slug: item.slug,
                        parent_id: item.parent_id,
                        children: [],
                        size_guide: null,
                        i18n: {title: item.i18n?.title || item.title}
                    };
                }
                
                if (item.category && !map[item.category.id]) {
                    map[item.category.id] = {
                        id: item.category.id,
                        title: item.category.title,
                        slug: item.category.slug,
                        parent_id: item.category.parent_id,
                        children: [],
                        i18n: {title: item.category.i18n?.title || item.category.title,}
                    };
                }
            }

            guideIds[guide.id] = guide.id
        }

        // Build full tree
        Object.values(map).forEach(cat => {
            if (cat.parent_id !== null && map[cat.parent_id]) {
                map[cat.parent_id].children.push(cat);
            }
        });
        const language_code = req['accept-language']
        const guideIdsArray = Object.values(guideIds);

        const styleFits = await db.StyleFit.findAll({
            where: { size_guide_id: guideIdsArray , status: 'active' },
            attributes: ['id', 'title', 'value', 'size_guide_id', 'measurements'],
            required: false,
            include: [
                {
                    model: db.MeasureGuide,
                    as: 'measure_guides',
                    attributes: [ 'title', 'value',],
                    where: {status:'active'},
                    through: { attributes: [] },
                    required: false,
                    include: [
                        {
                            model: db.MeasureGuideI18n,
                            as: 'MeasureGuideI18ns',
                            attributes: [ 'title', 'value',],
                            where: { language_code: language_code },
                            required: false,
                        }
                    ],
                },
                { model: db.Attachment, as: 'attachments' , attributes: [ 'path'] ,  required: false,through: { attributes: [] }},
                {
                    model: db.StyleFitI18n,
                    as: 'i18n',
                    where: { language_code: language_code },
                    attributes: ['title' , 'measurements'],
                    required: false
                }
            ]
        });

        // return styleFits

        // Attach size_guide to ORIGINAL leaf categories
        for (const guide of data) {
            for (const item of guide.categories) {
                if (map[item.id]) {
                    // return {styleFits , guide: guide.id , data: styleFits?.find(s => s.size_guide_id == guide.id)}

                    const styleFitArray = styleFits?.filter(s => s.size_guide_id == guide.id).map(sf => sf.get({ plain: true })) || [];

                    const mergedStyleFits = styleFitArray.map(fit => {
                        const mergedMeasureGuides =
                        fit?.measure_guides?.map((mg) => {
                            // mg is already a plain object now
                            const merged = { ...mg };

                            if (merged.MeasureGuideI18ns) {
                            merged.title =
                                 merged.title;

                            merged.value =
                                 merged.value;

                            merged.i18n = merged.MeasureGuideI18ns

                            delete merged.MeasureGuideI18ns; // clean removal
                            }

                            return merged;
                        }) || [];

                        return {
                            title: fit?.title,
                            value: fit?.value,
                            id: fit?.id,
                            i18n: {
                                title: fit?.i18n?.title || fit?.title,
                                value: fit?.value || null,
                            },
                            measure_guides : mergedMeasureGuides || null,
                            attachments :  fit?.attachments || null,
                            measurements: fit?.i18n?.measurements || fit?.measurements || null
                        };
                    });

                    map[item.id].size_guide = {
                        id: guide.id,

                        i18n: { 
                            title: guide.i18n?.title || guide.title,
                            description: guide.i18n?.value || guide.value,
                        },

                        title: guide.title,
                        description: guide.value,
                        style_fits: mergedStyleFits
                    };
                    
                }
            }
        }

        // FLATTEN ONLY 3rd LAYER → MOVE size_guide TO 2nd LAYER
        Object.values(map).forEach(parent => {
            // parent must be 2nd layer (its parent is root)
            if (
                parent.parent_id !== null &&
                map[parent.parent_id]?.parent_id === null
            ) {
                parent.children.forEach(child => {
                    if (child.size_guide && !parent.size_guide) {
                        parent.size_guide = child.size_guide;
                    }
                });

                delete parent.children;
            }
        });

        // RETURN ROOTS ONLY
        return Object.values(map)
            .filter(cat => cat.parent_id === null)
            .map(cat => ({
                ...cat,
                children: cat.children
            }));
    },

    showColorsProductBySlug: async (slug, req = {}) => {
        const product = await db.Product.findOne({
            where: { slug },
            attributes: ['id', 'title', 'slug'],
            include: [
                {
                    model: db.ProductAttachmentDetails,
                    as: 'attach_details',
                    attributes: ['id'],
                    include: [
                        {
                            model: db.ProductAttachmentDetailsAttachment,
                            as: 'prod_attach',
                            attributes: ['id', 'sequence'],
                            include: [
                                {
                                    model: db.Attachment,
                                    as: 'attachment',
                                    attributes: ['id', 'directory', 'path', 'mime_type',
                                        [Sequelize.fn(
                                            'CONCAT',
                                            process.env.ATTACHMENT_BASE_URL,
                                            Sequelize.fn(
                                                'COALESCE',
                                                Sequelize.col('attach_details.prod_attach.attachment.directory'),
                                                ''
                                            ),
                                            '/',
                                            Sequelize.col('attach_details.prod_attach.attachment.path')
                                        ),
                                        'image_url'
                                        ]
                                    ],
                                    include: {
                                        model: db.AttachmentResize,
                                        as: 'resize',
                                        required: false,
                                        attributes: ['id', 'width',
                                            [
                                                Sequelize.fn(
                                                    'CONCAT',
                                                    process.env.ATTACHMENT_BASE_URL,
                                                    Sequelize.fn(
                                                        'COALESCE',
                                                        Sequelize.col('attach_details.prod_attach.attachment.resize.directory'),
                                                        ''
                                                    ),
                                                    '/',
                                                    Sequelize.col('attach_details.prod_attach.attachment.resize.path')
                                                ),
                                                'image_url'
                                            ],
                                        ],
                                        where: {
                                            mime_type: {
                                                [Op.in]: ['image/webp', 'image/jpeg', 'image/jpg']
                                            },
                                            width: 600
                                        }
                                    }
                                },
                            ]
                        }
                    ]
                },
                {
                    model: db.Website,
                    as: 'websites',
                    where: { slug: req.appCode },
                    attributes: [],
                    through: {
                        where: {
                            deleted_at: null
                        },
                        attributes: []
                    }
                },
            ],
            order: [
                [
                    { model: db.ProductAttachmentDetails, as: 'attach_details' },
                    { model: db.ProductAttachmentDetailsAttachment, as: 'prod_attach' },
                    'sequence', 'ASC'
                ]
            ]
        });
        if (!product) throw new Error('PRODUCT_COLOR_VARIANT_NOT_FOUND');
        const colorVariants = await product.getCv({
            attributes: ['id', 'title', 'slug'],
            where: {
                status: 'active'
            },
            through: {
                where: {
                    deleted_at: null
                }
            },
            include: [
                {
                    model: db.ProductAttachmentDetails,
                    as: 'attach_details',
                    attributes: ['id'],
                    include: [
                        {
                            model: db.ProductAttachmentDetailsAttachment,
                            as: 'prod_attach',
                            attributes: ['id', 'sequence'],
                            include: [
                                {
                                    model: db.Attachment,
                                    as: 'attachment',
                                    attributes: ['id', 'directory', 'path', 'mime_type',
                                        [Sequelize.fn(
                                            'CONCAT',
                                            process.env.ATTACHMENT_BASE_URL,
                                            Sequelize.fn(
                                                'COALESCE',
                                                Sequelize.col('attach_details.prod_attach.attachment.directory'),
                                                ''
                                            ),
                                            '/',
                                            Sequelize.col('attach_details.prod_attach.attachment.path')
                                        ),
                                        'image_url'
                                        ]
                                    ],
                                    include: {
                                        model: db.AttachmentResize,
                                        as: 'resize',
                                        required: false,
                                        attributes: ['id', 'width',
                                            [
                                                Sequelize.fn(
                                                    'CONCAT',
                                                    process.env.ATTACHMENT_BASE_URL,
                                                    Sequelize.fn(
                                                        'COALESCE',
                                                        Sequelize.col('attach_details.prod_attach.attachment.resize.directory'),
                                                        ''
                                                    ),
                                                    '/',
                                                    Sequelize.col('attach_details.prod_attach.attachment.resize.path')
                                                ),
                                                'image_url'
                                            ],
                                        ],
                                        where: {
                                            mime_type: {
                                                [Op.in]: ['image/webp', 'image/jpeg', 'image/jpg']
                                            },
                                            width: 600
                                        }
                                    }
                                },
                            ]
                        }
                    ]
                },
                {
                    model: db.Website,
                    as: 'websites',
                    where: { slug: req.appCode },
                    attributes: [],
                    through: {
                        where: {
                            deleted_at: null
                        },
                        attributes: []
                    }
                }
            ],
            order: [
                [
                    { model: db.ProductAttachmentDetails, as: 'attach_details' },
                    { model: db.ProductAttachmentDetailsAttachment, as: 'prod_attach' },
                    'sequence', 'ASC'
                ]
            ]
        });
        
        const sProduct = {
            id: product.id,
            title: product.title,
            slug: product.slug,
            attach_details: product.attach_details
        }

        colorVariants.push(sProduct);
        return colorVariants;
    },

    getByProductCodes: async (product_code, req = {}) => {
        const appId = req.appId;
        const appCode = req.appCode
        const currencyCode = req.currencyCode;
        const languageCode = req['accept-language'];

        let include = [];
        let where = {};
        let queryOptions = {};

        const productCodes = Array.isArray(product_code)
            ? product_code.filter(Boolean)
            : [product_code].filter(Boolean);

        const { 
            mergedLocations,
            mergedWarehouses,
            defaultLocationValues,
            additionalLocationValues,
            defaultWarehouseValues,
            additionalWarehouseValues,
            additionalWebsiteSaleRule
        } = await HelperService.getWarehouseLocation(appId);
        
        const website = await db.Website.findOne({
            where: { slug: appCode },
            attributes: ['id', 'slug', 'is_vat_applicable', 'vat_based_on', 'vat_config_type'],
            raw: true
        });

        if (!mergedLocations.length || !mergedWarehouses.length) {
            return { modProduct: [], website };
        }

        const physicalWarehouse = await db.Warehouse.findAll({
            attributes: ['id'],
            where: { currency_code: currencyCode, status: 'active', is_store: true },
            raw: true,
            order: [['id', 'asc']]
        });
        let physicalWarehouseIds = [];
        if (physicalWarehouse && physicalWarehouse.length > 0) physicalWarehouseIds = physicalWarehouse.map(physicalWarehouse => physicalWarehouse.id);

        const variantAttributeMap = {
            AED: {
                sell_price: '"product_variants"."sell_price_aed"',
                cost_price: '"product_variants"."cost_price_aed"',
                sell_price_col: 'sell_price_aed'
            },
            USD: {
                sell_price: '"product_variants"."sell_price_usd"',
                cost_price: '"product_variants"."cost_price_usd"',
                sell_price_col: 'sell_price_usd'
            },
            default: {
                sell_price: '"product_variants"."sell_price"',
                cost_price: '"product_variants"."cost_price"',
                sell_price_col: 'sell_price'
            }
        };
        
        const priceAttributeMap = {
            AED: {
                sell_price: 'pv.sell_price_aed',
                price_qury: 'AND pv.sell_price_aed > 0',
                currency: 'AED'
            },
            USD: {
                sell_price: 'pv.sell_price_usd',
                price_qury: 'AND pv.sell_price_usd > 0',
                currency: 'USD'
            },
            default: {
                sell_price: 'pv.sell_price',
                currency: 'BDT'
            }
        };

        where = {
            status: 'active',
            product_code: {
                [Op.in]: productCodes
            }
        };

        let productAttribute = ['id', 'title', 'slug', 'product_code', 'variant_type', 'meta_title', 'meta_tags', 'meta_description', 'vat_applicable_for','variant_options',
            [
                literal(`(
                    SELECT ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price}
                    FROM product_variants AS pv
                    WHERE pv.product_id = "Product"."id" AND pv.status = 'active'
                    ORDER BY pv.sequence ASC
                    LIMIT 1
                )`),
                'sell_price'
            ],
            [
                literal(`(
                    SELECT CAST(COUNT(*) + 1 AS INTEGER)
                    FROM product_color_variants AS pcv
                    WHERE pcv.product_id = "Product"."id" AND pcv.deleted_at IS NULL
                )`),
                'total_color_variant'
            ],
            [
                literal(`(
                    SELECT CASE 
                        WHEN SUM(s.available_quantity) > 0 THEN TRUE 
                            ELSE FALSE 
                        END
                    FROM product_variants AS pv
                    JOIN stocks AS s ON s.product_variant_id = pv.id
                    LEFT JOIN website_products AS wp ON wp.product_id = "Product"."id" AND wp.website_id = ${appId} AND wp.deleted_at IS NULL
                    WHERE pv.product_id = "Product"."id"
                    AND pv.status = 'active'
                    AND s.warehouse_id IN (${mergedWarehouses.join(',')})
                    -- AND s.location_id IN (${mergedLocations.join(',')})
                    AND (
                        s.location_id = ${defaultLocationValues}
                        OR
                        s.location_id = ANY (
                            string_to_array(
                                COALESCE(wp.secondary_sale_locations, ''),
                                ','
                            )::INT[]
                        )
                    )
                )`),
                'has_website_stock'
            ],
        ];
        let variantAttribute = [
            'id',
            'product_id',
            // 'title',
            // 'type',
            // 'sku',
            // 'barcode',
            // 'purchase_order',
            // 'discount',
            // 'discount_type',
            // 'discount_start_date',
            // 'discount_end_date',
            [literal(variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].sell_price : variantAttributeMap.default.sell_price), 'sell_price'],
            // [literal(variantAttributeMap[currencyCode] ? variantAttributeMap[currencyCode].cost_price : variantAttributeMap.default.cost_price), 'cost_price'],
        ];

        if (physicalWarehouseIds.length > 0) {
            variantAttribute = [
                ...variantAttribute,
                [literal(`(SELECT CASE WHEN CAST(COALESCE(SUM(CASE WHEN s.available_quantity > 0 AND s.warehouse_id IN (${physicalWarehouseIds}) THEN
                     s.available_quantity END), 0) as INTEGER) > 0 THEN true ELSE false END FROM "stocks"
                      as s LEFT JOIN "warehouses" as w ON "w"."id" = "s"."warehouse_id"
                       WHERE "s"."product_variant_id" = "product_variants"."id" AND s.location_id=w.sale_location_id AND "s"."deleted_at" is NULL AND "w"."deleted_at" is NULL)`), 'store_stock'],
            ],
            productAttribute = [
                ...productAttribute,
                [
                    literal(`(
                        SELECT CASE 
                        WHEN CAST(COALESCE(SUM(
                            CASE 
                                WHEN s.available_quantity > 0 
                                    AND s.location_id = w.sale_location_id 
                                    AND s.warehouse_id IN (${physicalWarehouseIds.join(',')}) 
                                THEN s.available_quantity 
                                ELSE 0
                            END
                        ), 0) AS INTEGER) > 0
                        THEN TRUE 
                        ELSE FALSE 
                        END
                        FROM product_variants AS pv
                        LEFT JOIN stocks AS s ON s.product_variant_id = pv.id AND s.deleted_at IS NULL
                        LEFT JOIN warehouses AS w ON w.id = s.warehouse_id
                        WHERE pv.product_id = "Product"."id"
                    )`),
                    'has_store_stock'
                ]
            ]
        }

        include = [
            {
                model: db.Website,
                as: 'websites',
                required: true,
                attributes: ['title', 'slug'],
                through: {
                    attributes: []
                },
                where: {
                    id: {
                        [Op.in]: [appId]
                    }
                }
            },
            {
                ...promotionInclude(currencyCode, appId),
            },
            {
                model: db.ProductAttachmentDetails,
                as: 'attach_details',
                attributes: ['id', 'sequence'],
                required: false,
                separate: true, // own query; image ordering moved here from top-level order
                order: [[{ model: db.ProductAttachmentDetailsAttachment, as: 'prod_attach' }, 'sequence', 'ASC']],
                include: [
                    {
                        model: db.ProductAttachmentDetailsAttachment,
                        as: 'prod_attach',
                        attributes: ['id', 'sequence'],
                        include: [
                            {
                                model: db.Attachment,
                                as: 'attachment',
                                attributes: ['id', 'original_name', 'path', 'type',
                                    [
                                        Sequelize.fn(
                                            'CONCAT',
                                            process.env.ATTACHMENT_BASE_URL,
                                            Sequelize.fn(
                                                'COALESCE',
                                                Sequelize.col('prod_attach.attachment.directory'),
                                                ''
                                            ),
                                            '/',
                                            Sequelize.col('prod_attach.attachment.path')
                                        ),
                                        'image_url'
                                    ],
                                ],
                                include: {
                                    model: db.AttachmentResize,
                                    as: 'resize',
                                    required: false,
                                    attributes: ['id', 'path', 'width', 'height',
                                        [
                                            Sequelize.fn(
                                                'CONCAT',
                                                process.env.ATTACHMENT_BASE_URL,
                                                Sequelize.fn(
                                                    'COALESCE',
                                                    Sequelize.col('prod_attach.attachment.resize.directory'),
                                                    ''
                                                ),
                                                '/',
                                                Sequelize.col('prod_attach.attachment.resize.path')
                                            ),
                                            'image_url'
                                        ],
                                    ],
                                    where: {
                                        mime_type: {
                                            [Op.in]: ['image/webp', 'image/jpeg', 'image/jpg']
                                        },
                                        width: 1024
                                    }
                                }
                            },
                        ]
                    }
                ]
            },
            {
                model: db.ProductI18n,
                as: 'product_i18n',
                required: false,
                where: { language_code: languageCode },
                attributes: ['title', 'slug', 'description', 'description', 'details', 'meta_title', 'meta_tags', 'meta_description']
            },
        ]

        if (website && website.vat_based_on === 'product' && website.is_vat_applicable) {
            include = [
                ...include,
                {
                    model: db.VatProduct,
                    as: 'vats',
                    attributes: ['id'],
                    required: false,
                    separate: true, // own query; ordering moved here from top-level order
                    order: [['created_at', 'DESC']],
                    include: [
                        {
                            model: db.VatConfig,
                            as: 'vat_configs',
                            required: false,
                            attributes: ['id', 'title', 'computation_type', 'currency_code', 'amount'],
                            where: { is_active: true, currency_code: currencyCode }
                        }
                    ],
                },
                {
                    model: db.InventoryCategory,
                    as: 'inventoryCategory',
                    attributes: ['id'],
                    required: false,
                    include: [
                        {
                            model: db.VatConfig,
                            as: 'vatInvCategories',
                            required: false,
                            attributes: ['id', 'title', 'computation_type', 'currency_code', 'amount'],
                            where: { is_active: true, currency_code: currencyCode },
                            through: {
                                where: {
                                    deleted_at: null
                                }
                            }
                        }
                    ],
                }
            ]
        } else if (website && website.vat_based_on === 'website' && website.is_vat_applicable) {
            include[0].include = [
                {
                    model: db.VatConfig,
                    as: 'vat',
                    attributes: ['id', 'title', 'computation_type', 'currency_code', 'amount'],
                    where: { is_active: true, currency_code: currencyCode },
                    required: false
                }
            ]
        }

        queryOptions.where = where;
        queryOptions.include = include;
        queryOptions.attributes = productAttribute;

        const product = await db.Product.findAll(queryOptions);
        if (!product.length) throw new NotFoundError('PRODUCT_PRODUCT_NOT_FOUND');

        const modProduct = HelperService.productModifier(product, currencyCode, website) ?? null;
        return { modProduct, website };
    },
    getAllProducts: async (req, elasticsearchDocIds) => {
        let include = [];
        const language_code = req['accept-language']

        let minPrice = req.query.min_price || 0;
        let maxPrice = req.query.max_price;
        const colorIds = req.query.colors && req.query.colors.split(',').map(Number);
        const attributeIds = req.query.attributes && req.query.attributes.split(',').map(Number);
        const categorySlug = req.query.category_slug && req.query.category_slug.split(',');
        // console.log(req.appId);
        
        // const reqCategoryIds = req.query.categories && req.query.categories.split(',').map(Number);
        let reqCategoryIds = []

        if (categorySlug) {
            const categories = await db.Category.findAll({
                where: {
                    slug: {
                        [Op.in]: categorySlug,
                    },
                    status: 'active',
                    website_id: req.appId,
                    parent_id: null,
                    [Op.or]: [
                        { is_sale: false },
                        { is_sale: null },
                    ],
                },
                attributes: ['id']
            });
            reqCategoryIds.push(...categories.map(category => category.id));
        }

        // reqCategoryIds if parent then find also all child category ids and add to reqCategoryIds
        if (reqCategoryIds && reqCategoryIds.length > 0) {
            const childCategories = await db.Category.findAll({
                where: {
                    parent_id: {
                        [Op.in]: reqCategoryIds
                    }
                },
                attributes: ['id']
            });
            reqCategoryIds.push(...childCategories.map(category => category.id));
        }
        if (req.query.order === 'min_price' || req.query.order === 'max_price') req.query.order = 'price';

        const appId = req.appId;
        const currencyCode = req.currencyCode;

        let queryOptions = await ModelService.getQueryOptions(db.Product, req);
        const { mergedLocations,
            mergedWarehouses,
            defaultLocationValues } = await HelperService.getWarehouseLocation(appId);

        if (!mergedLocations.length || !mergedWarehouses.length) {
            return null;
        }

        const priceAttributeMap = {
            AED: {
                sell_price: 'pv.sell_price_aed',
                price_qury: 'AND pv.sell_price_aed > 0',
                currency: 'AED'
            },
            USD: {
                sell_price: 'pv.sell_price_usd',
                price_qury: 'AND pv.sell_price_usd > 0',
                currency: 'USD'
            },
            BDT: {
                sell_price: 'pv.sell_price',
                price_qury: 'AND pv.sell_price > 0',
                currency: 'BDT'
            },
            default: {
                sell_price: 'p.min_price',
                currency: 'BDT'
            }
        };

        const physicalWarehouse = await db.Warehouse.findAll({
            include: {
                model: db.Website,
                as: 'websites',
                attributes: ['id', 'title'],
                required: true,
                where: {
                    id: appId
                }
            },
            attributes: ['id'],
            where: { status: 'active', is_store: true },
            raw: true,
            order: [['id', 'asc']]
        });

        let physicalWarehouseIds = [];
        if (physicalWarehouse && physicalWarehouse.length > 0) physicalWarehouseIds = physicalWarehouse.map(physicalWarehouse => physicalWarehouse.id)
        const baseQuery = `WITH subquery_result AS (
                                SELECT
                                    pcs.product_id,
                                    pcs.category_id,
                                    pcs.sequence,
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price} AS sell_price,
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price} AS min_price,
                                    SUM ( CASE WHEN s.available_quantity < 0 THEN 0 ELSE s.available_quantity END ) as total_stock,
                                     -- has website stock
                                    CASE
                                        WHEN SUM(
                                            CASE 
                                                WHEN s.available_quantity > 0
                                                    AND s.warehouse_id IN (${mergedWarehouses})
                                                    -- For Stock Source Rules
                                                    AND (
                                                        s.location_id = ${defaultLocationValues}
                                                        OR
                                                        s.location_id = ANY (
                                                            string_to_array(
                                                                COALESCE(wp.secondary_sale_locations, ''),
                                                                ','
                                                            )::INT[]
                                                        )
                                                    )
                                                    -- End of Stock Source Rules
                                                    AND s.deleted_at IS NULL
                                                THEN s.available_quantity 
                                                ELSE 0 
                                            END
                                        ) > 0 THEN TRUE
                                        ELSE FALSE
                                    END AS has_website_stock,
                                     -- has store stock (physical warehouses)
                                    ${physicalWarehouseIds.length > 0 ? `
                                    CASE
                                        WHEN SUM(
                                            CASE 
                                                WHEN s.available_quantity > 0
                                                    AND s.warehouse_id IN (${physicalWarehouseIds})
                                                    AND s.location_id = w.sale_location_id
                                                    AND s.deleted_at IS NULL
                                                THEN s.available_quantity
                                                ELSE 0 
                                            END
                                        ) > 0 THEN TRUE
                                        ELSE FALSE
                                    END AS has_store_stock,
                                    ` : 'FALSE AS has_store_stock,'}
                                     -- total color variants (correlated subquery so it can't fan out the stocks join below)
                                        (
                                            (
                                                SELECT COUNT(DISTINCT pcv.id)
                                                FROM product_color_variants pcv
                                                INNER JOIN products p2 ON pcv.product_color_variant_id = p2.id
                                                    AND p2.deleted_at IS NULL
                                                    AND p2.status = 'active'
                                                INNER JOIN website_products wp2 ON wp2.product_id = p2.id
                                                    AND wp2.deleted_at IS NULL
                                                    AND wp2.website_id = ${appId}
                                                WHERE pcv.product_id = pcs.product_id
                                                    AND pcv.deleted_at IS NULL
                                            ) + 1
                                        )::INTEGER AS total_color_variant,
                                     -- has stock
                                    CASE
                                        WHEN SUM ( CASE WHEN (s.available_quantity > 0 AND s.warehouse_id IN (${mergedWarehouses}) AND s.location_id IN(${mergedLocations})) THEN s.available_quantity END ) > 0 THEN 1 
                                        ${physicalWarehouseIds.length > 0 ? `WHEN SUM ( CASE
                                            WHEN (s.available_quantity > 0 AND s.warehouse_id IN (${physicalWarehouseIds})) AND s.location_id=w.sale_location_id THEN
                                                s.available_quantity END) > 0 THEN 2` : ''}
                                        ${physicalWarehouseIds.length > 0 ? ` WHEN SUM ( CASE WHEN (s.available_quantity < 0 OR s.available_quantity IS NULL OR s.available_quantity = 0 AND s.warehouse_id IN (${physicalWarehouseIds})) THEN 0 END ) = 0 THEN 3` : ''}
                                        ELSE 4
                                END AS has_stock
                                FROM
                                    products p
                                    INNER JOIN product_category_sequences pcs ON pcs.product_id = p.id
                                        AND pcs.deleted_at IS NULL
                                    INNER JOIN website_products wp ON wp.product_id = p.id
                                        AND wp.deleted_at IS NULL
                                    INNER JOIN product_variants pv ON pv.product_id = p.id
                                        AND pv.status = 'active'
                                        AND pv.deleted_at IS NULL
                                    ${colorIds ? 'INNER JOIN product_tags pt ON pt.product_id = p.id' : ''}
                                    ${colorIds ? 'INNER JOIN tags t ON t.id = pt.tag_id' : ''}
                                    LEFT JOIN stocks s ON s.product_variant_id = pv.id
                                            AND s.deleted_at IS NULL
                                    LEFT JOIN warehouses w on s.warehouse_id = w.id
                                        AND w.deleted_at IS NULL
                                    ${attributeIds ? 'INNER JOIN product_variant_attribute_values pvav ON pvav.product_variant_id = pv.id' : ''}
                                WHERE
                                    p.id IN (${elasticsearchDocIds.join(',')})
                                    AND p.status = 'active'
                                    AND wp.website_id = ${appId}
                                    AND wp.deleted_at IS NULL
                                    ${(minPrice === 0 || minPrice > 0) && maxPrice ? `AND ${priceAttributeMap[currencyCode].sell_price} BETWEEN ${minPrice} AND ${maxPrice}` : ''}
                                    ${colorIds ? `AND pt.tag_id IN (${colorIds.join(',')}) AND t.is_filter IS TRUE AND t.status = 'active' AND t.type = 'color'` : ''}
                                    ${attributeIds ? `AND pvav.attribute_value_id IN (${attributeIds.join(',')})` : ''}
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].price_qury : ''}
                                    ${reqCategoryIds && reqCategoryIds.length > 0 ? `AND pcs.category_id IN (${reqCategoryIds.join(',')})` : ''} 
                                GROUP BY
                                    pcs.product_id,
                                    pcs.category_id,
                                    pcs.sequence,
                                    ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].sell_price : priceAttributeMap.default.sell_price},
                                    sell_price
                            ),
                            ranked_result AS (
                                SELECT
                                    product_id,
                                    category_id,
                                    sequence,
                                    has_stock,
                                    sell_price,
                                    has_website_stock,
                                    has_store_stock,
                                    total_color_variant,
                                    min_price,
                                    total_stock,
                                    COUNT(*) OVER () AS total_record,
                                    ROW_NUMBER() OVER (
                                        PARTITION BY product_id 
                                    ) AS rn
                                FROM subquery_result
                            ),
                            unique_count AS (
                                SELECT COUNT(DISTINCT product_id) AS total_unique_products
                                FROM ranked_result
                                WHERE rn = 1
                            )
                            SELECT
                                product_id,
                                category_id,
                                sequence,
                                total_record,
                                min_price,
                                total_stock,
                                sell_price,
                                has_website_stock,
                                has_store_stock,
                                total_color_variant,
                                (SELECT total_unique_products FROM unique_count) AS total_unique_products,
                                ROW_NUMBER() OVER (
                                    ORDER BY has_stock ASC, ${req.query.direction ? `min_price ${req.query.direction}` : 'sequence ASC'}
                                ) AS for_order
                            FROM ranked_result
                            WHERE rn = 1
                            ORDER BY for_order ASC`;

        const response = await db.sequelize.query(baseQuery);
      
        const [categoryRows] = await db.sequelize.query(`
            SELECT DISTINCT c.id, c.title, c.sequence, c.slug
            FROM products p
                INNER JOIN product_category_sequences pcs ON pcs.product_id = p.id
                    AND pcs.deleted_at IS NULL
                INNER JOIN categories c ON c.id = pcs.category_id
                    AND c.deleted_at IS NULL
                INNER JOIN website_products wp ON wp.product_id = p.id
                    AND wp.deleted_at IS NULL
                INNER JOIN product_variants pv ON pv.product_id = p.id
                    AND pv.status = 'active'
                    AND pv.deleted_at IS NULL
                ${colorIds ? 'INNER JOIN product_tags pt ON pt.product_id = p.id' : ''}
                ${colorIds ? 'INNER JOIN tags t ON t.id = pt.tag_id' : ''}
                ${attributeIds ? 'INNER JOIN product_variant_attribute_values pvav ON pvav.product_variant_id = pv.id' : ''}
            WHERE
                p.id IN (${elasticsearchDocIds.join(',')})
                AND c.parent_id IS NULL
                AND c.status = 'active'
                AND c.website_id = ${appId}
                AND p.status = 'active'
                AND wp.website_id = ${appId}
                ${(minPrice === 0 || minPrice > 0) && maxPrice ? `AND ${priceAttributeMap[currencyCode].sell_price} BETWEEN ${minPrice} AND ${maxPrice}` : ''}
                ${colorIds ? `AND pt.tag_id IN (${colorIds.join(',')}) AND t.is_filter IS TRUE AND t.status = 'active' AND t.type = 'color'` : ''}
                ${attributeIds ? `AND pvav.attribute_value_id IN (${attributeIds.join(',')})` : ''}
                ${priceAttributeMap[currencyCode] ? priceAttributeMap[currencyCode].price_qury : ''}
            ORDER BY c.sequence ASC, c.id ASC
        `);
        
        const categoryMap = new Map();
        categoryRows.forEach(item => {
            const categoryId = Number(item.id);
            if (!categoryMap.has(categoryId)) {
                categoryMap.set(categoryId, { id: categoryId, category: item.title, slug: item.slug });
            }
        });
        const categoryTitle = Array.from(categoryMap.values());

        const total_product = response && response[0].length > 0 ? Number(response[0][0].total_unique_products) : 0;

        const ids = response[0]?.map(val => val.product_id) || [];

        include = [
            {
                model: db.ProductI18n,
                as: 'product_i18n',
                attributes: ['title', 'slug', 'meta_title', 'meta_description'],
                where: {
                    language_code: language_code
                },
                required: false,
            },
            {
                ...promotionInclude(currencyCode, appId),
            },
            {
                model: db.ProductAttachmentDetails,
                as: 'attach_details',
                attributes: ['id', 'sequence'],
                required: false,
                include: [
                    {
                        model: db.ProductAttachmentDetailsAttachment,
                        as: 'prod_attach',
                        attributes: ['id', 'sequence'],
                        include: [
                            {
                                model: db.Attachment,
                                as: 'attachment',
                                attributes: ['id', 'original_name', 'path', 'type',
                                    [
                                        Sequelize.fn(
                                            'CONCAT',
                                            process.env.ATTACHMENT_BASE_URL,
                                            Sequelize.fn(
                                                'COALESCE',
                                                Sequelize.col('attach_details.prod_attach.attachment.directory'),
                                                ''
                                            ),
                                            '/',
                                            Sequelize.col('attach_details.prod_attach.attachment.path')
                                        ),
                                        'image_url'
                                    ],
                                ],
                                include: {
                                    model: db.AttachmentResize,
                                    as: 'resize',
                                    required: false,
                                    attributes: ['id', 'width', 'height',
                                        [
                                            Sequelize.fn(
                                                'CONCAT',
                                                process.env.ATTACHMENT_BASE_URL,
                                                Sequelize.fn(
                                                    'COALESCE',
                                                    Sequelize.col('attach_details.prod_attach.attachment.resize.directory'),
                                                    ''
                                                ),
                                                '/',
                                                Sequelize.col('attach_details.prod_attach.attachment.resize.path')
                                            ),
                                            'image_url'
                                        ],
                                    ],
                                    where: {
                                        width: 600,
                                        mime_type: {
                                            [Op.in]: ['image/webp', 'image/jpeg', 'image/jpg']
                                        }
                                    }
                                }
                            },
                        ]
                    }
                ]
            },
            {
                model: db.Tag,
                as: 'tags',
                attributes: ['title', 'styles'],
                where: {
                    status: 'active',
                    type: 'product',
                    is_filter: false
                },
                through: { attributes: [], where: { deleted_at: null } },
                required: false,
                include: [
                    {
                        model: db.TagI18n,
                        as: 'tag_i18n',
                        attributes: ['title'],
                        where: {
                            language_code: language_code
                        },
                        required: false
                    }
                ]
            }
        ]

        let queryOptions2 = {};
        queryOptions2.attributes = ['id', 'title', 'product_code', 'slug',];

        queryOptions2.where = {
            id: { [Op.in]: ids },
        };
        queryOptions2.include = include;

        let order2 = [
            [{ model: db.ProductAttachmentDetails, as: 'attach_details' }, { model: db.ProductAttachmentDetailsAttachment, as: 'prod_attach' }, 'sequence', 'ASC'],
        ];

        queryOptions2.order = order2;

        let products = await db.Product.findAll(queryOptions2);
        products = products.map(product => product.toJSON());
        // Sequelize product lookup
        const productMap = new Map(
            products.map(product => [
                Number(product.id),
                product
            ])
        );

        // PostgreSQL calculated-data lookup
        const resultMap = new Map(
            response[0].map(row => [
                Number(row.product_id),
                row
            ])
        );
        let reorderedProductList;
        // Elasticsearch relevance order
        if (!req.query.order || req.query.order !== 'price') {

            reorderedProductList = elasticsearchDocIds
                .map(id => {
                    const product = productMap.get(Number(id));

                    if (!product) {
                        return null;
                    }

                    const result = resultMap.get(Number(id));

                    if (result) {
                        product.has_website_stock = result.has_website_stock;
                        product.has_store_stock = result.has_store_stock;
                        product.total_color_variant = result.total_color_variant;
                        product.sell_price = result.sell_price;
                    }

                    return product;
                })
                .filter(Boolean);
        }
        // Price ASC
        else if (req.query.direction === 'asc') {

            reorderedProductList = response[0]
                .map(row => {
                    const product = productMap.get(Number(row.product_id));

                    if (!product) {
                        return null;
                    }

                    product.has_website_stock = row.has_website_stock;
                    product.has_store_stock = row.has_store_stock;
                    product.total_color_variant = row.total_color_variant;
                    product.sell_price = row.sell_price;

                    return product;
                })
                .filter(Boolean)
                .sort(
                    (a, b) =>
                        Number(a.sell_price) - Number(b.sell_price)
                );
        }

        // Price DESC
        else {

            reorderedProductList = response[0]
                .map(row => {
                    const product = productMap.get(Number(row.product_id));

                    if (!product) {
                        return null;
                    }

                    product.has_website_stock = row.has_website_stock;
                    product.has_store_stock = row.has_store_stock;
                    product.total_color_variant = row.total_color_variant;
                    product.sell_price = row.sell_price;

                    return product;
                })
                .filter(Boolean)
                .sort(
                    (a, b) =>
                        Number(b.sell_price) - Number(a.sell_price)
                );
        }

        // Pagination
        reorderedProductList = reorderedProductList.slice(
            queryOptions.offset,
            queryOptions.offset + queryOptions.limit
        );
        // if (total_product === 0) throw new NotFoundError('PRODUCT_PRODUCT_NOT_FOUND');
  
        return {
            count: total_product,
            rows: HelperService.productModifier(reorderedProductList ?? [], currencyCode),
            categories: categoryTitle
        };
    },
};

ProductRepository.name = 'ProductRepository';
module.exports = ProductRepository;