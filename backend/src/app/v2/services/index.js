'use strict';

// Common services
const ModelService = require('./common/model.service');
const DiscountCalculationService = require('./common/discount-calculation.service');
const HelperService = require('./common/helper.service');
const VatCalculationService = require('./common/vat-calculation.service');
const LoggerService = require('./common/logger.service');
const LanguageConvertService = require('./common/language-convert.service');

// Model services
const ProductService = require('./model/product/product.service');
const CategoryService = require('./model/product/category.service');
const SectionService = require('./model/product/section.service');


module.exports = {
    ModelService,
    DiscountCalculationService,
    HelperService,
    VatCalculationService,
    ProductService,
    LoggerService,
    LanguageConvertService,
    CategoryService,
    SectionService
};