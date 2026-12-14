'use strict';

const { ModelService, SectionService } = require('../../services');

const LayoutController = {
    /**
     * get all Categories Section
     * @param {*} req 
     * @param {*} res 
     * @param {*} next 
     */
    getCategoriesLayout: async (req, res, next) => {
        try {
            const result = await SectionService.getCategoriesSection(req);
            if (result) ModelService.successResponse(res, result);
        } catch (error) {
            next(error);
        }
    }
};

module.exports = LayoutController;
