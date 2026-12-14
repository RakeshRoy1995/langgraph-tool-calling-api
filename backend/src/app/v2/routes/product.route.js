'use strict';
const express = require('express');
const controller = require('../controllers');
const router = express.Router();

//Products routes
router.get('/products', controller.ProductController.index);
router.get('/product-categories-options', controller.ProductController.indexProductCategories);
router.get('/categories/:category_slug/products', controller.ProductController.getAllProductsByCategory);
router.get('/categories/:category_slug/sections', controller.SectionController.getCategoriesSections);
router.get('/categories/:category_slug/breadcrumbs', controller.CategoryController.getBreadCrumbs);
router.get('/categories/:category_slug/layouts', controller.CategoryController.getCategoriesLayouts);
router.get('/products/size-guide', controller.ProductController.getAllSizeGuide);
router.get('/products/:slug/colors_variants', controller.ProductController.showColorsProductBySlug);
// MUST stay above the '/products/:slug' catch-all below, or that route swallows it.
router.get('/products/:slug/variants', controller.ProductController.showVariantsBySlug);
router.get('/products/:product_slug/breadcrumbs', controller.ProductController.getBreadCrumbs);
router.get('/products/:product_slug/stylefit', controller.ProductController.getStyleFit);
router.get('/products/recently-viewed-products', controller.ProductController.recentlyViewedProducts);
router.get('/products/:slug', controller.ProductController.show);
router.get('/related-products', controller.ProductController.relatedProducts);
router.get('/product-filter-options', controller.ProductController.getProductFilterOptions);
// router.get('/bread-crumbs/:category_slug', controller.ProductController.getBreadCrumbs);
router.get('/categories/:category_slug', controller.CategoryController.getCategories);

router.get('/products-auto-suggestions', controller.ProductController.getAutoSuggestions);
router.get('/products-trending', controller.ProductController.getTrendingSearch);
router.get('/products-search', controller.ProductController.getAllProducts);

module.exports = router;