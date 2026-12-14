'use strict';

function trimStringProperties(obj) {
    if (obj !== null && typeof obj === 'object') {
        for (var prop in obj) {
            // if the property is an object trim it too
            if (typeof obj[prop] === 'object') {
                trimStringProperties(obj[prop]);
            }

            // if it's a string remove begin and end whitespaces
            if (typeof obj[prop] === 'string') {
                obj[prop] = obj[prop].trim();
            }
        }
    }
}

// trimRequest middleware: trim all request object: body, params, query
module.exports = (req, res, next) => {
    if (req.body) trimStringProperties(req.body);
    if (req.params) trimStringProperties(req.params);
    if (req.query) trimStringProperties(req.query);

    next();
};
