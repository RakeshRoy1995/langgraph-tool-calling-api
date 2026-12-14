'use strict';

module.exports = (req, res, next) => {
    Object.keys(req.body).forEach(function (key) {
        if (req.body[key] === undefined || req.body[key] === '') {
            req.body[key] = null;
        }
    });
    next()
};