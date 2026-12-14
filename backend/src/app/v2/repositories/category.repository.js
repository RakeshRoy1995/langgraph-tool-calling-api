'use strict';

const ModelService = require('../services/common/model.service');
const HelperService = require('../services/common/helper.service');
const db = require('../../models');
const { Sequelize, literal } = require('sequelize');

const sanitizeLayoutLink = (link, countryCode, languageCode) => {
    const replaced = link.replace(/{countryCode}/g, countryCode).replace(/{languageCode}/g, languageCode);
    if (/^(https?:)?\/\/[^/]/i.test(replaced)) return replaced;
    return replaced.replace(/\/{2,}/g, '/');
};

const CategoryRepository = {
    /**
     * get all products
     * @param {*} req 
     * .
     * @returns 
     */
    getCategories: async (req) => {
        const categorySlug = req.params.category_slug;
        const languageCode = req['accept-language'].toLowerCase();
        const countryCode = req.countryCode.toLowerCase();
        const queryOptions = await ModelService.getQueryOptions(db.Category, req);
        const region = req.countryCode.toLowerCase();
        const parentCategory = await db.Category.findOne({
            where: { status: 'active', slug: categorySlug, website_id: req.appId },
            attributes: ['id', 'title', 'description', 'category_page_title', 'meta_title', 'meta_description', 'meta_tags', 'slug', 'status', 'show_shop_by_category'],
            include: [
                {
                    model: db.CategoryI18n,
                    as: 'category_i18n',
                    attributes: ['title', 'description', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'category_page_title'],
                    where: { language_code: languageCode },
                    required: false
                }
            ]
        });
        if (!parentCategory) return null;

        if (!parentCategory.show_shop_by_category) {
            return {
                ...parentCategory?.toJSON(),
                children_count: 0,
                children: [],
            };
        }


        let where = {};
        let include = [];
        const attributes = [
            'id',
            'title',
            'description',
            'category_page_title',
            'meta_title',
            'meta_description',
            'meta_tags',
            'slug',
            [literal(`CONCAT('/${region}/${languageCode}/s/', "Category"."slug")`), 'link'],
            // [literal(`CONCAT('/s/', "Category"."slug")`), 'link'],
            'sequence'
        ];

        where = {
            status: 'active',
        };

        include = [
            {
                model: db.Category,
                as: 'category',
                attributes: [],
                where: { status: 'active', slug: categorySlug, show_shop_by_category: true },
                required: true
            },
            {
                model: db.CategoryI18n,
                as: 'category_i18n',
                attributes: ['title', 'description', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'category_page_title'],
                where: { language_code: languageCode },
                required: false
            },
            {
                model: db.Attachment,
                as: 'attachment',
                attributes: [
                    'id',
                    'original_name',
                    'path',
                    [
                        Sequelize.literal(`
                            CONCAT(
                                '${process.env.ATTACHMENT_BASE_URL}',
                                COALESCE("attachment"."directory", ''),
                                '/',
                                "attachment"."path"
                            )
                        `),
                        'image_url'
                    ]
                ],
                required: false,
                include: [
                    {
                        model: db.AttachmentResize,
                        as: 'resize',
                        required: false,
                        attributes: [
                            'id',
                            'width',
                            'height',
                            [
                                Sequelize.literal(`
                                    CONCAT(
                                        '${process.env.ATTACHMENT_BASE_URL}',
                                        COALESCE("attachment->resize"."directory", ''),
                                        '/',
                                        "attachment->resize"."path"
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
                ]
            },
            {
                model: db.Tag,
                as: 'tags',
                attributes: ['title', 'styles'],
                where: { status: 'active', type: 'category', is_filter: false },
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
        ];

        let order = [['sequence', 'ASC']];
        queryOptions.where = where;
        queryOptions.attributes = attributes;
        queryOptions.include = include;
        queryOptions.include = include;
        queryOptions.order = order;

        const categories = await db.Category.findAndCountAll({
            ...queryOptions
        });

        if (!categories) throw new Error('PRODUCT_CATEGORY_NOT_FOUND');

        return {
            ...parentCategory?.toJSON(),
            children_count: categories.count,
            children: categories.rows,
        };
    },

    getCategoriesLayouts: async (req) => {
        const categorySlug = req.params.category_slug;
        const languageCode = req['accept-language'].toLowerCase();
        const countryCode = req.countryCode.toLowerCase();
        const queryOptions = await ModelService.getQueryOptions(db.LayoutConfig, req);
        let where = { is_active: true };
        let attributes = ['id', 'title', 'slug', 'row', 'column_start', 'column_end', 'type', 'layout_mode', 'sequence', 'options'];
        let include = [
            {
                model: db.Category,
                as: 'categories',
                required: true,
                where: { status: 'active', slug: categorySlug, website_id: req.appId },
                attributes: [],
                through: {
                    attributes: []
                },
            },
            {
                model: db.LayoutBlock,
                as: 'blocks',
                required: false,
                where: { is_active: true },
                attributes: {
                    exclude: ['status', 'is_active', 'created_by', 'updated_by', 'deleted_by', 'created_at', 'updated_at', 'deleted_at']
                },
                through: {
                    attributes: []
                },
                include: [
                    {
                        model: db.LayoutBlockI18n,
                        as: 'block_i18n',
                        required: false,
                        attributes: ['title', 'description', 'contents', 'options', 'link'],
                        where: {
                            language_code: languageCode
                        }
                    }
                ]
            }
        ];
        queryOptions.attributes = attributes;
        queryOptions.include = include;
        queryOptions.where = where;

        const categoryLayouts = await db.LayoutConfig.findAndCountAll({
            ...queryOptions
        });
        if (!categoryLayouts) throw new Error('PRODUCT_CATEGORY_LAYOUT_NOT_FOUND');
        const updatedCategoryLayouts = CategoryRepository.updateLayoutLink(categoryLayouts, countryCode, languageCode);
        return updatedCategoryLayouts;
    },

    /**
     * Get Bread Crumbs
     * @param {*} req 
     * @returns 
     */
    getBreadCrumbs: async (req) => {
        const categorySlug = req.params.category_slug;
        const languageCode = req['accept-language'].toLowerCase();
        const countryCode = req.countryCode.toLowerCase();
        const breadCrumb = await db.Category.findOne({
            where: { status: 'active', slug: categorySlug },
            attributes: ['id', 'title', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'parent_id'],
            include: [
                {
                    model: db.Category,
                    as: 'category',
                    attributes: ['id', 'title', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'parent_id'],
                    include: [
                        {
                            model: db.Category,
                            as: 'category',
                            attributes: ['id', 'title', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'parent_id'],
                            include: [
                                {
                                    model: db.Category,
                                    attributes: ['id', 'title', 'slug', 'meta_title', 'meta_description', 'meta_tags', 'parent_id'],
                                    as: 'category',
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

    updateLayoutLink: (data, countryCode, languageCode) => {
        for (const item of data.rows) {
            for (const block of item.blocks) {
                // content mobile link update
                for (const mobileContent of block.contents.mobile) {
                    if (mobileContent?.link) {
                        mobileContent.link = sanitizeLayoutLink(mobileContent.link, countryCode, languageCode);
                    }
                    for (const dropItem of mobileContent.dropItems) {
                        if (dropItem?.content?.slides) {
                            for (const slide of dropItem.content.slides) {
                                // replace {countryCode} with countryCode and {languageCode} with languageCode
                                if (slide?.button?.actionUrl) {
                                    slide.button.actionUrl = sanitizeLayoutLink(slide.button.actionUrl, countryCode, languageCode);
                                }
                            }
                        }
                        if (dropItem?.content?.link) {
                            dropItem.content.link = sanitizeLayoutLink(dropItem.content.link, countryCode, languageCode);
                        }
                    }
                }

                // content tablet link update
                for (const tabletContent of block.contents.tablet) {
                    if (tabletContent?.link) {
                        tabletContent.link = sanitizeLayoutLink(tabletContent.link, countryCode, languageCode);
                    }
                    for (const dropItem of tabletContent.dropItems) {
                        if (dropItem?.content?.slides) {
                            for (const slide of dropItem.content.slides) {
                                if (slide?.button?.actionUrl) {
                                    slide.button.actionUrl = sanitizeLayoutLink(slide.button.actionUrl, countryCode, languageCode);
                                }
                            }
                        }
                        if (dropItem?.content?.link) {
                            dropItem.content.link = sanitizeLayoutLink(dropItem.content.link, countryCode, languageCode);
                        }
                    }           
                }

                // content desktop link update
                for (const desktopContent of block.contents.desktop) {
                    if (desktopContent?.link) {
                        desktopContent.link = sanitizeLayoutLink(desktopContent.link, countryCode, languageCode);
                    }
                    for (const dropItem of desktopContent.dropItems) {
                        if (dropItem?.content?.slides) {
                            for (const slide of dropItem.content.slides) {
                                if (slide?.button?.actionUrl) {
                                    slide.button.actionUrl = sanitizeLayoutLink(slide.button.actionUrl, countryCode, languageCode);
                                }
                            }
                        }
                        if (dropItem?.content?.link) {
                            dropItem.content.link = sanitizeLayoutLink(dropItem.content.link, countryCode, languageCode);
                        }
                    }
                }

                if (block.block_i18n) {
                    // content i18n mobile link update
                    for (const mobileContent of block.block_i18n.contents.mobile) {
                        if (mobileContent?.link) {
                            mobileContent.link = sanitizeLayoutLink(mobileContent.link, countryCode, languageCode);
                        }
                        for (const dropItem of mobileContent.dropItems) {
                            if (dropItem?.content?.slides) {
                                for (const slide of dropItem.content.slides) {
                                    // replace {countryCode} with countryCode and {languageCode} with languageCode
                                    if (slide?.button?.actionUrl) {
                                        slide.button.actionUrl = sanitizeLayoutLink(slide.button.actionUrl, countryCode, languageCode);
                                    }
                                }
                            }
                            if (dropItem?.content?.link) {
                                dropItem.content.link = sanitizeLayoutLink(dropItem.content.link, countryCode, languageCode);
                            }
                        }
                    }

                    // content i18n tablet link update
                    for (const tabletContent of block.block_i18n.contents.tablet) {
                        if (tabletContent?.link) {
                            tabletContent.link = sanitizeLayoutLink(tabletContent.link, countryCode, languageCode);
                        }
                        for (const dropItem of tabletContent.dropItems) {
                            if (dropItem?.content?.slides) {
                                for (const slide of dropItem.content.slides) {
                                    if (slide?.button?.actionUrl) {
                                        slide.button.actionUrl = sanitizeLayoutLink(slide.button.actionUrl, countryCode, languageCode);
                                    }
                                }
                            }
                            if (dropItem?.content?.link) {
                                dropItem.content.link = sanitizeLayoutLink(dropItem.content.link, countryCode, languageCode);
                            }
                        }
                    }

                    // content i18n desktop link update
                    for (const desktopContent of block.block_i18n.contents.desktop) {
                        if (desktopContent?.link) {
                            desktopContent.link = sanitizeLayoutLink(desktopContent.link, countryCode, languageCode);
                        }
                        for (const dropItem of desktopContent.dropItems) {
                            if (dropItem?.content?.slides) {
                                for (const slide of dropItem.content.slides) {
                                    if (slide?.button?.actionUrl) {
                                        slide.button.actionUrl = sanitizeLayoutLink(slide.button.actionUrl, countryCode, languageCode);
                                    }
                                }
                            }
                            if (dropItem?.content?.link) {
                                dropItem.content.link = sanitizeLayoutLink(dropItem.content.link, countryCode, languageCode);
                            }
                        }
                    }
                }
            }
        }

        return data;
    }
};

module.exports = CategoryRepository;