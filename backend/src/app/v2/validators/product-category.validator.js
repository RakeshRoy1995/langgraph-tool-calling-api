const Joi = require('joi');

const validator = (schema) => (payload) =>
    schema.validate(payload, { abortEarly: false, errors: { label: 'key', wrap: { label: false } } });


const productCategorySchema = Joi.object({
    direction: Joi.string().valid('', 'asc', 'desc').insensitive(),
    min_price:  Joi.number().allow(null).optional(),
    max_price: Joi.number().optional().allow(null),
    colors: Joi.string().pattern(/^(?:\d+(?:,|$))+$/).allow(null).optional(),
    attributes: Joi.string().pattern(/^(?:\d+(?:,|$))+$/).allow(null).optional(),
    categories: Joi.string().pattern(/^(?:\d+(?:,|$))+$/).allow(null).optional(),
    q: Joi.string().disallow(';', '--', '/*', '*/').allow(null).optional(),
    page: Joi.number().integer().allow(null).optional(),
    order: Joi.string().allow(null).optional()
}).unknown(true);


const validate = validator(productCategorySchema);
module.exports = { name: 'ProductCategoryValidator', validate };