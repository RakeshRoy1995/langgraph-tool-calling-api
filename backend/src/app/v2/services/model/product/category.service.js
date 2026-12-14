'use strict';
const { CategoryRepository } = require('../../../repositories');
const RedisService = require('../../common/redis.service');

const LAYOUT_TTL = 3600;
const EMPTY_LAYOUT_TTL = 300;

const inflightLayouts = new Map();

const buildLayoutKey = (req) => {
    const slug = req.params.category_slug;
    const lang = req['accept-language'];
    const country = req.countryCode;
    const appCode = req.appCode;
    const page = req.query.page || 1;
    const limit = req.query.limit || '';
    const order = req.query.order || '';
    const direction = req.query.direction || '';
    return `layouts:${appCode}:${country}:${lang}:${slug}:p${page}:l${limit}:o${order}:${direction}`;
};

const loadLayouts = async (key, loader) => {
    if (inflightLayouts.has(key)) return inflightLayouts.get(key);
    const promise = loader().finally(() => inflightLayouts.delete(key));
    inflightLayouts.set(key, promise);
    return promise;
};

const fetchLayoutsFromDb = async (req, key) => {
    const result = await CategoryRepository.getCategoriesLayouts(req);
    const flat = result ? JSON.parse(JSON.stringify(result)) : { count: 0, rows: [] };
    const ttl = flat.count === 0 ? EMPTY_LAYOUT_TTL : LAYOUT_TTL;
    await RedisService.setWithTtl(key, flat, ttl);
    return flat;
};

const CategoryService = {
    /**
     * get all products from products repository
     * @param {*} req 
     * @returns 
     */
    getCategories: async (req) => {
        // Read-only path: run in autocommit, no explicit transaction needed.
        return CategoryRepository.getCategories(req);
    },

    getCategoriesLayouts: async (req) => {
        const layoutKey = buildLayoutKey(req);
        const cached = await RedisService.get(layoutKey);
        if (cached) return cached;
        return loadLayouts(layoutKey, () => fetchLayoutsFromDb(req, layoutKey));
    },

    /**
     * get related products from products repository
     * @param {*} req 
     * @returns 
     */
    getBreadCrumbs: async (req) => {
        return await CategoryRepository.getBreadCrumbs(req);
    },
}

module.exports = CategoryService;