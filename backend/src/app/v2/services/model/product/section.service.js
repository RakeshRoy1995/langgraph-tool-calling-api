'use strict';
const { SectionRepository } = require('../../../repositories');
const RedisService = require('../../common/redis.service');

const STRUCTURE_TTL = process.env.CACHE_TTL_SECONDS || 60;
const EMPTY_STRUCTURE_TTL = process.env.CACHE_TTL_SECONDS || 60;
const STOCK_TTL = process.env.CACHE_TTL_SECONDS || 60;

const inflightStructure = new Map();

const buildStructureKey = (req) => {
    const slug = req.params.category_slug;
    const lang = req['accept-language'];
    const currency = req.currencyCode;
    const country = req.countryCode;
    const appCode = req.appCode;
    const page = req.query.page || 1;
    const limit = req.query.limit || '';
    const order = req.query.order || '';
    const direction = req.query.direction || '';
    return `sections:${appCode}:${country}:${lang}:${currency}:${slug}:p${page}:l${limit}:o${order}:${direction}`;
};

const buildStockKey = (appId, countryCode, productId) =>
    `stock:${appId}:${countryCode}:${productId}`;

const collectProductIds = (sections) => {
    const ids = [];
    if (!sections.rows) return ids;
    for (const section of sections.rows) {
        if (section.item_type !== 'product' || !Array.isArray(section.section_items)) continue;
        for (const item of section.section_items) {
            if (item?.product?.id) ids.push(item.product.id);
        }
    }
    return [...new Set(ids)];
};

const hydrateStockFlags = async (sections, req) => {
    const productIds = collectProductIds(sections);
    if (productIds.length === 0) return;

    const appId = req.appId;
    const countryCode = req.countryCode;
    const keys = productIds.map(id => buildStockKey(appId, countryCode, id));
    const cached = await RedisService.mGet(keys);

    const stockMap = {};
    const missing = [];
    cached.forEach((val, i) => {
        if (val) stockMap[productIds[i]] = val;
        else missing.push(productIds[i]);
    });

    if (missing.length > 0) {
        const fresh = await SectionRepository.getStockFlagsForProducts(missing, appId);
        const toSet = {};
        for (const id of missing) {
            const flags = fresh[id] || { has_website_stock: false, has_store_stock: false };
            stockMap[id] = flags;
            toSet[buildStockKey(appId, countryCode, id)] = flags;
        }
        await RedisService.mSetWithTtl(toSet, STOCK_TTL);
    }

    for (const section of sections.rows) {
        if (section.item_type !== 'product' || !Array.isArray(section.section_items)) continue;
        for (const item of section.section_items) {
            const flags = item?.product?.id && stockMap[item.product.id];
            if (!flags) continue;
            item.product.has_website_stock = flags.has_website_stock;
            item.product.has_store_stock = flags.has_store_stock;
        }
    }
};

const loadStructure = async (key, loader) => {
    if (inflightStructure.has(key)) return inflightStructure.get(key);
    const promise = loader().finally(() => inflightStructure.delete(key));
    inflightStructure.set(key, promise);
    return promise;
};

const fetchStructureFromDb = async (req, key) => {
    const result = await SectionRepository.getCategoriesSection(req);
    const flat = result ? JSON.parse(JSON.stringify(result)) : { count: 0, rows: [] };
    const ttl = flat.count === 0 ? EMPTY_STRUCTURE_TTL : STRUCTURE_TTL;
    await RedisService.setWithTtl(key, flat, ttl);
    return flat;
};

const SectionService = {
    /**
     * get all products from products repository
     * @param {*} req
     * @returns
     */
    getCategoriesSection: async (req) => {
        const structureKey = buildStructureKey(req);
        let sections = await RedisService.get(structureKey);

        if (!sections) {
            sections = await loadStructure(structureKey, () => fetchStructureFromDb(req, structureKey));
        }

        await hydrateStockFlags(sections, req);
        return sections;
    }

}

module.exports = SectionService;
