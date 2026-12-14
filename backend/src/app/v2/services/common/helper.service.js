'use strict';
const fs = require('fs');
const db = require('../../../models');
const { Op } = require('sequelize');

const HelperService = {
    asyncForEach: async (array, callback) => {
        if (array) {
            for (let index = 0; index < array.length; index++) {
                await callback(array[index], index, array);
            }
        }
    },

    addDays: async (days = 0) => {
        let today = new Date();
        today.setDate(today.getDate() + days);
        return today;
    },

    generateSerialNumber: (num) => {
        const today = new Date();
        let year = today.getFullYear();
        let month = (today.getMonth() + 1).toString().padStart(2, '0');
        return year.toString() + month.toString() + num.toString().padStart(4, '0')
    },

    getYoutubeID: async (url) => {
        let ID = '';
        url = url.replace(/(>|<)/gi, '').split(/(vi\/|v=|\/v\/|youtu\.be\/|\/embed\/)/);
        if (url[2] !== undefined) {
            ID = url[2].split(/[^0-9a-z_\-]/i);
            ID = ID[0];
        } else {
            ID = url;
        }
        return ID;
    },

    getNestedChildren: async (arr, parent_id) => {
        let out = [];
        for (let i in arr) {
            if (arr[i].parent_id === parent_id) {
                let children = await HelperService.getNestedChildren(arr, arr[i].id);

                if (children.length) {
                    arr[i].children = children
                }
                out.push(arr[i]);
            }
        }
        return out
    },

    generateOtp: async () => {
        const digits = '0123456789';
        let otp = '';
        for (let i = 0; i < 4; i++) {
            otp += digits[Math.floor(Math.random() * 10)];
        }
        return otp;
    },

    /**
     * Format language for dynamic model
     * @param {*} language
     * @returns
     */
    formatLanguageName: (language,) => {
        return language ? `${language.charAt(0).toUpperCase()}${language.slice(1)}` : 'Arabic';
    },

    /**
     * Remove images
     * @param imagename
     * @returns
     */
    fileExists: async (filename) => {
        try { fs.accessSync(filename); return true; }
        catch (err) {
            if (err.code === 'ENOENT') {
                return false;
            } else { throw err; }
        }
    },

    /**
     * Generate Breadcrumb
     * @param {*} data 
     * @param {*} arr 
     * @returns 
     */
    generateBreadCrumb: (data, arr = [], countryCode, languageCode) => {
        let prefix = (data.parent_id || !data.category) ? '/s/' : '/c/';
        arr.unshift({
            id: data.id,
            title: data.title,
            slug: data.slug,
            link: `/${countryCode}/${languageCode}${prefix}${data.slug}`,
            meta_title: data.meta_title,
            meta_description: data.meta_description,
            meta_tags: data.meta_tags,
            i18n : data?.i18n ? { ...data?.i18n?.dataValues, link: `/${countryCode}/${languageCode}${prefix}${data?.i18n?.slug}` } : null
        });
        if (data.category) {
            HelperService.generateBreadCrumb(data.category.dataValues, arr, countryCode, languageCode);
        }

        return arr;
    },

    productModifier: (product, currencyCode, website, promotionDetails) => {
        let selectedProduct = !Array.isArray(product) ? [product] : product;
        
        return selectedProduct.map(_item => {
            
            let discount_amount = 0;

            let itemPromotionDetails = promotionDetails;

            if (!itemPromotionDetails) {
                itemPromotionDetails = _item?.promotion_details?.promotion_settings ?? null;
            }

            if (itemPromotionDetails) {
                discount_amount = HelperService.productPromotionDiscount(
                    _item,
                    itemPromotionDetails
                );
            }

            let item = JSON.parse(JSON.stringify(_item));

            delete item.promotion_details;
            
            return {
                ...item,
                discount_amount: Number(discount_amount.toFixed(2)),
                currency: currencyCode,
                promotion: itemPromotionDetails
            };
        })
    },

    productPromotionDiscount: (variant, promotion) => {
        if (variant.sell_price === 0) return 0;
        if (promotion?.discount_type === 'percent') {
            return ((variant?.dataValues?.sell_price * promotion.discount_amount) / 100);
        } else if (promotion.discount_type === 'flat') {
            return promotion.discount_amount;
        } else if (promotion.discount_type === 'fixed') {
            return variant.dataValues.sell_price - promotion.discount_amount;
        } else {
            return 0;
        }
    },

    getMinMaxFromCollection: (data, targetAttribute) => {
        if (Array.isArray(data) && data.length > 0 && targetAttribute) {
            return data.reduce(
                (acc, product) => {
                    return {
                        min: Math.min(acc.min, product[targetAttribute]),
                        max: Math.max(acc.max, product[targetAttribute]),
                    };
                },
                { min: Infinity, max: -Infinity }
            );
        } else {
            throw new Error("The data format is valid");
        }
    },
    getWarehouseLocation: async (appId) => {

        const defaultSettings = await db.AdminSettings.findAll({
            where: {
                [Op.and]: [
                    {
                        [Op.or]: [
                            { title: 'default_website_sale_location_id' },
                            { title: 'default_website_sale_warehouse_id' },
                            { title: 'additional_website_sale_location_id' },
                            { title: 'additional_website_sale_warehouse_id' },
                            { title: 'additional_website_sale_rule' }
                        ]
                    },
                    { website_id: appId }
                ]
            },
            attributes: ['title', 'value'],
            raw: true
        });

        const getValue = (setting) => {
            const value = setting ? setting.value : null;
            return value ? value.split(',').map(val => parseInt(val.trim())).filter(val => !isNaN(val) && val > 0) : [];
        };

        const defaultLocationValues = getValue(defaultSettings.find(setting => setting.title === 'default_website_sale_location_id'));
        const additionalLocationValues = getValue(defaultSettings.find(setting => setting.title === 'additional_website_sale_location_id'));
        const defaultWarehouseValues = getValue(defaultSettings.find(setting => setting.title === 'default_website_sale_warehouse_id'));
        const additionalWarehouseValues = getValue(defaultSettings.find(setting => setting.title === 'additional_website_sale_warehouse_id'));
        const additionalWebsiteSaleRule = defaultSettings.find(setting => setting.title === 'additional_website_sale_rule')?.value || '';

        const mergedLocations = [...defaultLocationValues, ...additionalLocationValues];
        const mergedWarehouses = [...defaultWarehouseValues, ...additionalWarehouseValues];

        return {
            mergedLocations,
            mergedWarehouses,
            defaultLocationValues,
            additionalLocationValues,
            defaultWarehouseValues,
            additionalWarehouseValues,
            additionalWebsiteSaleRule
        }
    },

    /**
     * Build a safe, tokenized keyword-search condition for RAW SQL.
     *
     * The query is split on whitespace into tokens; every token must match at
     * least one of the given columns (AND across tokens, OR across columns).
     * Each token is matched with a case-insensitive substring (ILIKE), so word
     * order and extra whitespace no longer break the search. Tokens are fully
     * escaped for a single-quoted SQL literal and LIKE wildcards (`%`, `_`) are
     * neutralised, so this is safe to interpolate into a raw query.
     *
     * @param {string} q raw user search input
     * @param {string[]} columns qualified column names, e.g. ['p.product_code', 'p.title']
     * @param {string} emptyValue SQL returned when q has no tokens (default 'TRUE')
     * @returns {string} a SQL boolean expression
     */
    buildKeywordSearchCondition: (q, columns, emptyValue = 'TRUE') => {
        const tokens = String(q ?? '').trim().split(/\s+/).filter(Boolean);
        if (!tokens.length) return emptyValue;
        return tokens.map(token => {
            const escaped = token
                .replace(/\\/g, '\\\\')            // backslash first (LIKE escape char)
                .replace(/'/g, '\'\'')              // SQL string-literal quote
                .replace(/[%_]/g, m => '\\' + m); // literalise LIKE wildcards
            const pattern = `'%${escaped}%'`;
            return '(' + columns.map(col => `${col} ILIKE ${pattern}`).join(' OR ') + ')';
        }).join(' AND ');
    },

    /**
     * Build a safe, tokenized keyword-search condition as a Sequelize `where`
     * fragment (for Op-based queries). Same semantics as
     * buildKeywordSearchCondition: AND across tokens, OR across columns, matched
     * with ILIKE substring so word order/whitespace don't matter. Values are
     * bound by Sequelize, so this is injection-safe.
     *
     * @param {string} q raw user search input
     * @param {string[]} columns model attribute names, e.g. ['title', 'slug', 'product_code']
     * @returns {object} a Sequelize where object (matches nothing when q is blank)
     */
    buildKeywordSearchWhere: (q, columns) => {
        const tokens = String(q ?? '').trim().split(/\s+/).filter(Boolean);
        // Blank query keeps prior behaviour (matches nothing); returns a
        // spreadable where-object so it composes with sibling conditions.
        if (!tokens.length) return { [Op.and]: [db.Sequelize.literal('FALSE')] };
        return {
            [Op.and]: tokens.map(token => ({
                [Op.or]: columns.map(col => ({ [col]: { [Op.iLike]: `%${token}%` } }))
            }))
        };
    }

};

HelperService.name = 'HelperService';
module.exports = HelperService;
