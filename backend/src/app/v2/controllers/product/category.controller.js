'use strict';

const { ModelService, CategoryService } = require('../../services');

const CategoryController = {
    /**
     * get all products
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    getCategories: async (req, res, next) => {
        try {
            const result = await CategoryService.getCategories(req);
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
            const result = await CategoryService.getBreadCrumbs(req);
            ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },
    getCategoriesLayouts: async (req, res, next) => {
        try {
            const result = await CategoryService.getCategoriesLayouts(req);
            if (result) ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    },
};

module.exports = CategoryController;
