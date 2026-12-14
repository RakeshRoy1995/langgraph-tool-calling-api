'use strict';

const { Sequelize, literal, Op } = require('sequelize');
const ModelService = require('../services/common/model.service');
const HelperService = require('../services/common/helper.service');
const { productPromotionDiscount } = require('../services/common/vat-calculation.service');
const db = require('../../models');

const SectionRepository = {
    /**
     * get all products
     * @param {*} req 
     * .
     * @returns 
     */
    getCategoriesSection: async (req) => {
        const categorySlug = req.params.category_slug;
        const languageCode = req['accept-language'].toLowerCase();
        const countryCode = req.countryCode.toLowerCase();
        const currencyCode = req['currencyCode'];
        const appId = req.appId;
        let attributes = ['id', 'title',
            [literal(`CONCAT('/${countryCode.toLowerCase()}/${languageCode.toLowerCase()}', "link")`), 'link'],
            'type', 'item_type', 'sequence', 'limit', 'row', 'column_start', 'column_end'];
        const queryOptions = await ModelService.getQueryOptions(db.Section, req);
        let where = {
            is_active: true,
            website_id: appId
        };
        let include = [];

        include = [
            {
                model: db.Category,
                as: 'categories',
                where: { status: 'active', slug:  categorySlug, website_id: appId },
                required: true,
                attributes: [],
                through: {
                    attributes: []
                },
            }
        ]
        queryOptions.where = where;
        queryOptions.attributes = attributes;
        queryOptions.include = include;
        queryOptions.order = [
            ['row', 'asc'],
            // ['sequence', 'asc']
        ];
        
        const sections = await db.Section.findAndCountAll({
            ...queryOptions
        });

        let priceAttribute = {
            AED: 'pv.sell_price_aed',
            USD: 'pv.sell_price_usd',
            BDT: 'pv.sell_price'
        }

        // Warehouse/location config depends only on appId, which is constant for
        // the whole request. Resolve it once (lazily, on the first product
        // section) and reuse it across every section instead of re-querying per
        // section.
        let warehouseContext = null;
        const getWarehouseContext = async () => {
            if (warehouseContext) return warehouseContext;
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
            if (physicalWarehouse && physicalWarehouse.length > 0) physicalWarehouseIds = physicalWarehouse.map(physicalWarehouse => physicalWarehouse.id);

            const { mergedLocations, mergedWarehouses } = await HelperService.getWarehouseLocation(appId);
            warehouseContext = { physicalWarehouseIds, mergedLocations, mergedWarehouses };
            return warehouseContext;
        };

        if (sections.rows.length > 0) {
            for await (const section of sections.rows) {
                if (section.item_type === 'product') {
                    const sectionItems = await db.SectionItem.findAll({
                        where: { section_id: section.id, is_active: true },
                        attributes: ['id', 'sequence'],
                        include: [
                            {
                                model: db.Product,
                                as: 'product',
                                where: {
                                    status: 'active'
                                },
                                attributes: [
                                    'id',
                                    'title',
                                    'slug',
                                    'meta_title',
                                    'meta_description',
                                    'product_code',
                                    [literal(`(
                                        SELECT CAST(COUNT(*) AS INTEGER) + 1
                                        FROM product_color_variants AS pcv
                                        WHERE pcv.product_id = "product"."id" AND pcv.deleted_at IS NULL
                                    )`), 'total_color_variant'],
                                    [
                                        literal(`(
                                            SELECT ${priceAttribute[currencyCode]}
                                            FROM product_variants AS pv
                                            WHERE pv.product_id = "product"."id"
                                            ORDER BY pv.id ASC
                                            LIMIT 1
                                        )`),
                                        'sell_price'
                                    ],
                                    [literal(`'${req.currencyCode}'`), 'currency']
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
                                                        attributes: ['id', 'original_name', 'path',
                                                            [
                                                                Sequelize.literal(`
                                                                    CONCAT(
                                                                        '${process.env.ATTACHMENT_BASE_URL}',
                                                                        COALESCE("product->attach_details->prod_attach->attachment"."directory", ''),
                                                                        '/',
                                                                        "product->attach_details->prod_attach->attachment"."path"
                                                                    )
                                                                `),
                                                                'image_url'
                                                            ]
                                                        ],
                                                        include: {
                                                            model: db.AttachmentResize,
                                                            as: 'resize',
                                                            required: false,
                                                            attributes: ['id', 'width', 'height',
                                                                [
                                                                    Sequelize.literal(`
                                                                        CONCAT(
                                                                            '${process.env.ATTACHMENT_BASE_URL}',
                                                                            COALESCE("product->attach_details->prod_attach->attachment->resize"."directory", ''),
                                                                            '/',
                                                                            "product->attach_details->prod_attach->attachment->resize"."path"
                                                                        )
                                                                    `),
                                                                    'image_url'
                                                                ]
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
                                        ...promotionInclude(currencyCode)
                                    },
                                    {
                                        model: db.Tag,
                                        as: 'tags',
                                        attributes: ['title', 'styles'],
                                        through: { attributes: [], where: { deleted_at: null } },
                                        where: { status: 'active', type: 'product', is_filter: false },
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
                                    }
                                ]
                            }
                        ],
                        order: [
                            ['sequence', 'asc'],
                            [
                                { model: db.Product, as: 'product' },
                                { model: db.ProductAttachmentDetails, as: 'attach_details' },
                                { model: db.ProductAttachmentDetailsAttachment, as: 'prod_attach' },
                                'sequence',
                                'ASC'
                            ]
                        ],
                        limit: section.limit
                    });
                    calculatePromotion(sectionItems);
                    section.setDataValue('section_items', sectionItems);
                } else if (section.item_type === 'category') {
                    const sectionItem = await db.SectionItem.findAll({
                        where: { section_id: section.id, is_active: true },
                        attributes: ['id', 'sequence'],
                        include: [
                            {
                                model: db.Category,
                                as: 'category',
                                where: { status: 'active' },
                                attributes: [
                                    'id',
                                    'title',
                                    'description',
                                    'meta_title',
                                    'meta_description',
                                    'meta_tags',
                                    'slug',
                                    'attachment_id',
                                    [literal(`CONCAT('/${countryCode}/${languageCode}/s/', "category"."slug")`), 'link']
                                    // [literal(`CONCAT('/s/', "category"."slug")`), 'link']
                                ],
                                include: [
                                    {
                                        model: db.CategoryI18n,
                                        as: 'category_i18n',
                                        required: false,
                                        where: {
                                            language_code: languageCode
                                        },
                                        attributes: ['id', 'title', 'slug', 'description', 'meta_title', 'meta_description']
                                    },
                                    {
                                        model: db.Attachment,
                                        as: 'attachment',
                                        attributes: ['id', 'original_name', 'path'],
                                        required: false
                                    },
                                    {
                                        model: db.Tag,
                                        as: 'tags',
                                        attributes: ['title', 'styles'],
                                        where : { status: 'active', type: 'category', is_filter: false },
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
                                    }
                                ]
                            }
                        ],
                        order: [['sequence', 'asc']],
                        limit: section.limit
                    })
                    section.setDataValue('section_items', sectionItem)
                }
            }
        }
        if (!sections) throw new Error('PRODUCT_CATEGORY_SECTION_NOT_FOUND');
        return sections;
    },

    /**
     * Bulk stock flags lookup for a list of product IDs.
     * Returns: { [productId]: { has_website_stock, has_store_stock } }
     */
    getStockFlagsForProducts: async (productIds, appId) => {
        const result = {};
        if (!productIds || productIds.length === 0) return result;

        const physicalWarehouse = await db.Warehouse.findAll({
            include: {
                model: db.Website,
                as: 'websites',
                attributes: ['id'],
                required: true,
                where: { id: appId }
            },
            attributes: ['id'],
            where: { status: 'active', is_store: true },
            raw: true,
            order: [['id', 'asc']]
        });
        const physicalWarehouseIds = (physicalWarehouse || []).map(w => w.id);
        const { mergedLocations, mergedWarehouses } = await HelperService.getWarehouseLocation(appId);

        const idList = productIds.map(id => parseInt(id, 10)).filter(Boolean);
        if (idList.length === 0) return result;

        const webStockSafe = mergedLocations.length > 0 && mergedWarehouses.length > 0;
        const storeStockSafe = physicalWarehouseIds.length > 0;

        const webStockExpr = webStockSafe
            ? `BOOL_OR(s.available_quantity > 0
                       AND pv.status = 'active'
                       AND s.location_id IN (${mergedLocations.join(',')})
                       AND s.warehouse_id IN (${mergedWarehouses.join(',')}))`
            : `FALSE`;

        const storeStockExpr = storeStockSafe
            ? `BOOL_OR(s.available_quantity > 0
                       AND s.location_id = w.sale_location_id
                       AND s.warehouse_id IN (${physicalWarehouseIds.join(',')}))`
            : `FALSE`;

        const rows = await db.sequelize.query(
            `SELECT pv.product_id,
                    COALESCE(${webStockExpr}, FALSE) AS has_website_stock,
                    COALESCE(${storeStockExpr}, FALSE) AS has_store_stock
             FROM product_variants pv
             LEFT JOIN stocks s ON s.product_variant_id = pv.id AND s.deleted_at IS NULL
             LEFT JOIN warehouses w ON w.id = s.warehouse_id
             WHERE pv.product_id IN (:productIds)
             GROUP BY pv.product_id`,
            {
                replacements: { productIds: idList },
                type: db.Sequelize.QueryTypes.SELECT
            }
        );

        for (const id of idList) {
            result[id] = { has_website_stock: false, has_store_stock: false };
        }
        for (const row of rows) {
            result[row.product_id] = {
                has_website_stock: !!row.has_website_stock,
                has_store_stock: !!row.has_store_stock
            };
        }
        return result;
    }
};

const promotionInclude = (currencyCode, language_code = 'en') => {
    return {
        model: db.ProductPromotionSetting,
        as: 'promotion_details',
        where: {
            currency_code: currencyCode,
        },
        order: [['created_at', 'DESC']],
        required: false,
        attributes: ['id', 'product_id', 'promotion_setting_id', 'created_at'],
        include: [{
            model: db.PromotionSetting,
            as: 'promotion_settings',
            where: {
                status: 'active',
                currency_code: currencyCode,
                applicable_for: { [Op.in]: ['all', 'web'] },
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
                },
            },
            attributes: ['title', 'discount_type', 'amount_type', 'discount_amount', 'min_purchase_amount', 'max_discount_amount', 'currency_code', 'currency_id'],
            include: [
                {
                    model: db.PromotionSettingsI18n,
                    as: 'prom_s_i18n',
                    attributes: ['title'],
                    where: {
                        language_code: language_code
                    },
                    required: false
                }
            ],
            required: false
        }]
    }
}

const calculatePromotion = (sectionItems) => {
    sectionItems.forEach(sectionItem => {
        sectionItem.product.dataValues.discount_amount = 0;
        sectionItem.product.dataValues.promotion = null;
        if (sectionItem.product && sectionItem?.product?.promotion_details?.promotion_settings) {
            const discountAmount = productPromotionDiscount(sectionItem.product.dataValues, sectionItem.product.promotion_details.promotion_settings);
            sectionItem.product.dataValues.discount_amount = discountAmount;
            sectionItem.product.dataValues.promotion = sectionItem.product.promotion_details?.promotion_settings;
        }
        delete sectionItem.product.dataValues.promotion_details;
    });
}

module.exports = SectionRepository;