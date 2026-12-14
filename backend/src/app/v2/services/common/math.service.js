'use strict';

const formatNumber = (value, minDecimal = 2, maxDecimal = 2) => {
    if (typeof value !== 'number') return '';

    // Fix decimal places within the given range
    let fractionalValue = value.toLocaleString('en-US', {
        minimumFractionDigits: minDecimal,
        maximumFractionDigits: maxDecimal
    });
    fractionalValue = fractionalValue.replace(/,/g, '');
    return parseFloat(fractionalValue);
}

module.exports = {
    formatNumber
};