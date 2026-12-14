'use strict';
const { ProductRepository } = require('../../../repositories');
const { calculateProductVat, calculateProductVariantsVat, calculateMinPriceVat } = require('../../common/vat-calculation.service')

const ProductService = {
    /**
     * get all products from products repository
     * @param {*} req 
     * @returns 
     */
    getAll: async (req) => {
        const products = await ProductRepository.all(req);
        if (!products) return { count: 0, rows: [] }
        return products;
    },
    getAllProductCategories: async (req) => {
        const categories = await ProductRepository.allCategoriesBySearchQuery(req);
        return categories?.map(item => ({
            id:item?.id,
            title: item?.category_i18n?.title ?item?.category_i18n?.title : item?.title ,
            slug: item?.slug,
            parent_id: item?.parent_id,
        }));

    },
    getAllProducts: async (req, ids) => {
        const products = await ProductRepository.getAllProducts(req, ids);
        if (!products) return { count: 0, rows: [] }
        return products;
    },
    /**
     * get all products from products repository
     * @param {*} req 
     * @returns 
     */
    getAllProductsByCategory: async (req) => {
        const searchProducts = await ProductRepository.getAllProductsByCategory(req);
        if (!searchProducts) return { count: 0, rows: [] }
        return searchProducts;
    },

    /**
     * get one product from products repository
     * @param {*} req 
     * @returns 
     */
    // getOne: async (req) => {
    //     const slug = req.params.slug;
    //     const { modProduct, website } = await ProductRepository.getBySlug(slug,req);
    //     return calculateProductVat(modProduct, website);
    // },

    /**
     * get related products from products repository
     * @param {*} req 
     * @returns 
     */
    // getRelatedProducts: async (req) => {
    //     return await ProductRepository.relatedProducts(req);
    // },

    /**
     * get related products from products repository
     * @param {*} req 
     * @returns 
     */
    getProductFilterOptions: async (req) => {
        return ProductRepository.getProductFilterOptionsByCategory(req);
    },

    /**
     * get related products from products repository
     * @param {*} req 
     * @returns 
     */
    getBreadCrumbs: async (req) => {
        return await ProductRepository.getBreadCrumbs(req);
    },
    getStyleFit: async (req) => {
        return await ProductRepository.getStyleFit(req);
    },

    getAllSizeGuide: async (req) => {
        return await ProductRepository.getAllSizeGuide(req);
    },
    // v2 i18n product details
    /**
     * get one product from products repository
     * @param {*} req 
     * @returns 
     */
    getOne: async (req) => {
        const slug = req.params.slug;
        const prodInfo = await ProductRepository.getBySlug(slug,req);
        // Light payload: no product_variants, so the price block is derived from min_price.
        // Variants + real-time stock now live on getVariantsBySlug below.
        return calculateMinPriceVat(prodInfo.modProduct, prodInfo.website, req);
    },

    /**
     * get one product's variant attributes + real-time stock from products repository
     * Never cached -- see documentation/PDP_VARIANT_STOCK_SPLIT_PLAN.md (§6).
     * @param {*} req 
     * @returns 
     */
    getVariantsBySlug: async (req) => {
        const slug = req.params.slug;
        const prodInfo = await ProductRepository.getVariantsBySlug(slug, req);
        const product = await calculateProductVariantsVat(prodInfo.modProduct, prodInfo.website, req);
        if (!product) return null;

        // Shape to the published contract. `websites` / `inventoryCategory` are only
        // carried this far so resolveProductVat can read the VAT config off them -- they
        // are scaffolding, not payload, and must not reach the client.
        return {
            product_id: product.id,
            slug: product.slug,
            currency: product.currency,
            variant_type: product.variant_type,
            variant_options: product.variant_options,
            has_website_stock: product.has_website_stock,
            has_store_stock: product.has_store_stock,
            is_vat_applicable: product.is_vat_applicable,
            vat_config_type: product.vat_config_type,
            vat: product.vat,
            promotion: product.promotion,
            product_variants: product.product_variants,
        };
    },

    showColorsProductBySlug: async (req) => {
        const slug = req.params.slug;
        const product = await ProductRepository.showColorsProductBySlug(slug,req);
        return product
    },

    // v2 i18n related product
    /**
     * get related products from products repository
     * @param {*} req 
     * @returns 
     */
    getRelatedProducts: async (req) => {
        return await ProductRepository.relatedProducts(req);
    },

    recentlyViewedProducts: async (req) => {

        const codes = req.query.code
            ? req.query.code.split(',')
            : [];

        const prodInfo = await ProductRepository.getByProductCodes(codes,req);
        const products = []

        for (let index = 0; index < prodInfo?.modProduct?.length; index++) {
            const product = prodInfo?.modProduct[index];
            const product_with_vat_Calculation = await calculateProductVat(product, prodInfo.website, req);
            products.push(product_with_vat_Calculation)
        }
        return products
    },

}

ProductService.name = 'ProductService';
module.exports = ProductService;