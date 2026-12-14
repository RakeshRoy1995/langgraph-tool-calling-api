'use strict';

const ProductRepository = require('./product.repository');
const LanguageRepository = require('./language.repository');
const WebsiteContentRepository = require('./website-content.repository');
const WebsiteRepository = require('./website.repository');
const CategoryRepository = require('./category.repository');
const SectionRepository = require('./section.repository');

module.exports = {
    ProductRepository,
    LanguageRepository,
    WebsiteContentRepository,
    WebsiteRepository,
    CategoryRepository,
    SectionRepository
};
