
module.exports = Object.freeze({
    name: 'ErrorConstant',
    // SERVER ERROR
    SERVER_ERROR: 'Internal Server Error',

    // PRODUCTS ERROR
    PRODUCTS_CREATION_FAIL: 'Products creation failed!',
    PRODUCTS_FETCH_FAIL: 'Products fetching error!',
    PRODUCTS_NOT_FOUND: 'Products not found!',
    RELATED_PRODUCTS_NOT_FOUND: 'Related products not found',

    // CATEGORIES ERROR
    CATEGORIES_FETCH_FAIL: 'Categories fetching error!',
    CATEGORIES_NOT_FOUND: 'Categories not found!',

    INVALID_CURRENCY_CODE: 'Invalid currency code, the acceptable currencies are BDT,USD and AED',
    INVALID_APP_ID: 'Invaid Request'
});
