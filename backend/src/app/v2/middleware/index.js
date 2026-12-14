'use strict';
const makeNullMiddleware = require('./makeNull.middleware');
const trimMiddleware = require('./trim.middleware');
const errorMiddleware = require('./error.middleware');
const websiteMiddleware = require('./website.middleware');

module.exports = {
    makeNullMiddleware,
    trimMiddleware,
    errorMiddleware,
    websiteMiddleware,
};
