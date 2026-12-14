/* eslint-disable quotes */
'use strict';
const axios = require('axios');
const RedisService = require('../../services/common/redis.service');
const { ModelService, ProductService } = require('../../services');
const { ProductCategoryValidator } = require('../../validators');
const mongodbQueueService = require('../../services/jobs/mongodb-job.service');
const ioRedisConnection = require('../../../../config/ioredis.config');

const ProductController = {
    /**
     * get all products
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    index: async (req, res, next) => {
        try {
            const result = await ProductService.getAll(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },
    indexProductCategories: async (req, res, next) => {
        try {
            const result = await ProductService.getAllProductCategories(req);
            ModelService.successResponse(res, result, 'Product Categories List');
        } catch (error) {
            next(error);
        }
    },
    getAllProductsByCategory: async (req, res, next) => {
        try {
            const { error } = ProductCategoryValidator.validate(req.query);
            if (error) {
                return next(error);
            }

            const result = await ProductService.getAllProductsByCategory(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },

    /**
     * get one product
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    // show: async (req, res, next) => {
    //     try {
    //         const result = await ProductService.getOne(req);
    //         ModelService.successResponse(res, result);
    //     } catch (error) {
    //         next(error);
    //     }
    // },

    /**
     * get related products
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    // relatedProducts: async (req, res, next) => {
    //     try {
    //         const result = await ProductService.getRelatedProducts(req);
    //         ModelService.successResponse(res, result);
    //     } catch (error) {
    //         next(error);
    //     }
    // },

    /**
     * get related products
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    getProductFilterOptions: async (req, res, next) => {
        try {
            const result = await ProductService.getProductFilterOptions(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },

    /**
     * get breadcrumb
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    getBreadCrumbs: async (req, res, next) => {
        try {
            const result = await ProductService.getBreadCrumbs(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },
    /**
     * get breadcrumb
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    getStyleFit: async (req, res, next) => {
        try {
            const result = await ProductService.getStyleFit(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },
    getAllSizeGuide: async (req, res, next) => {
        try {
            const result = await ProductService.getAllSizeGuide(req);
            ModelService.successResponse(res, result);
        }
        catch (error) {
            next(error);
        }
    },
    // v2 i18n product details
    /**
     * get one product
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    show: async (req, res, next) => {
        try {
            const result = await ProductService.getOne(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },

    // v2 i18n related product
    /**
     * get related products
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    relatedProducts: async (req, res, next) => {
        try {
            const result = await ProductService.getRelatedProducts(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },

    /**
     * get one product's variant attributes + real-time stock
     * Never cached -- see documentation/PDP_VARIANT_STOCK_SPLIT_PLAN.md (§6).
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    showVariantsBySlug: async (req, res, next) => {
        try {
            const result = await ProductService.getVariantsBySlug(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },

    showColorsProductBySlug: async (req, res, next) => {
        try {
            const result = await ProductService.showColorsProductBySlug(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },
    getAutoSuggestions: async (req, res, next) => {
        try {
            const response = await axios.get(
                `${process.env.ES_SERVICE_URL}/es/products-auto-suggestions`,
                {
                    params: req.query,
                    headers: {
                        ...req.headers,
                        appcode: 'ilyn-bd',
                        'Accept-Language': 'en',
                        appId: req.appId
                    },
                    timeout: 30000,
                }
            )

            ModelService.successResponse(res, response.data.data, "Auto Suggestions");
        } catch (error) {
            console.log(error);
            next(error);
        }
    },
    getTrendingSearch: async (req, res, next) => {
        try {
            let trending_search = await RedisService.get('trending');

            if (!trending_search) {
                const response = await axios.get(
                    `${process.env.ES_SERVICE_URL}/es-trending/products-trending`,
                    {
                        params: req.query,
                        headers: {
                            appcode: 'ilyn-bd',
                            'Accept-Language': 'en',
                            // Authorization: `Bearer ${process.env.ES_SERVICE_TOKEN}`,
                        },
                        timeout: 30000,
                    });

                trending_search = response?.data?.data?.map((item) => ({
                    title: item?.title,
                    sequence: item?.sequence
                })).sort((a, b) => a.sequence - b.sequence);

                await RedisService.set('trending', trending_search);
            }

            let result = [];
            for (let i = 0; i < trending_search.length; i++) {
                result.push({
                    keyword: trending_search[i]?.title,
                    sequence: trending_search[i]?.sequence,
                });
            }

            ModelService.successResponse(res, result, 'Trending Search');

        } catch (error) {
            console.log(error);
            next(error);
        }
    },
    getAllProducts: async (req, res, next) => {
        try {
            const q = req.query.q?.trim();
            let redisKey = null;
            const customer = req?.customer || null;
            if (q) {
                // redisKey = `product-search:${req.query.q}`;
                redisKey = `product-search:${JSON.stringify(req.query)}`;
                const cachedData = await RedisService.getJson(redisKey);
                if (cachedData && cachedData.length > 0) {
                    await mongodbQueueService.addMongodbJob(q, customer);
                    return ModelService.successResponse(res, cachedData[0]);
                }
            }
            const response = await axios.get(
                `${process.env.ES_SERVICE_URL}/es/products-search`,
                {
                    params: req.query,
                    headers: {
                        appcode: 'ilyn-bd',
                        'Accept-Language': 'en',
                        // Authorization: `Bearer ${process.env.ES_SERVICE_TOKEN}`,
                    },
                    timeout: 30000,
                });
            // console.log("🚀 > product.controller.js:268 > response:", response.data);

            const ids = response?.data?.data?.ids;
            // const ids = response?.data?.data?.map((item) => item.id);
            // console.log("🚀 > product.controller.js:271 > ids:", ids);
            // ids.push(30178)
            if (!ids || ids.length === 0) {
                return ModelService.successResponse(res, { count: 0, rows: [] });
            }
            let result = null;
            if (redisKey) {
                //call index worker
                await mongodbQueueService.addMongodbJob(q, customer);
                result = await ProductService.getAllProducts(req, ids);
                // await RedisService.setJson(redisKey, result, 5 * 60);
            }

            ModelService.successResponse(res, result);
            // ModelService.successResponse(res, response.data.data);
        } catch (error) {
            console.log("error: ", error);
            ModelService.errorResponse(res, error?.response?.data || "Something went wrong");
        }
    },

    recentlyViewedProducts: async (req, res, next) => {
        try {
            const result = await ProductService.recentlyViewedProducts(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },

};

ProductController.name = 'ProductController';
module.exports = ProductController;
