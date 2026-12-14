'use strict';
const productRoute = require('./product.route');
const { errorMiddleware } = require('../middleware');
const websiteMiddleware = require('../middleware/website.middleware');
const responseCache = require('../../common/cache/response-cache.middleware');

module.exports = function (app) {
    // responseCache runs BEFORE websiteMiddleware so a cache HIT skips the DB entirely
    // (including the per-request website lookup). See documentation/REDIS_RESPONSE_CACHE_PLAN.md.
    app.use('/v2',[ responseCache('v2'), websiteMiddleware ], productRoute);
    app.use(errorMiddleware);
};
