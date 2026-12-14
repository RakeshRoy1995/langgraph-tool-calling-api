// const moment = require('moment');
// const { ProductConstant } = require('../../constant');

const discountCalculationService = {
    calculateDiscount: async (product) => {
        // const currentDate = moment(new Date()).format('YYYY-MM-DD HH:mm:ss');

        if (product.product_variants.length > 0 || product.product_variants.length != '') {
            product.product_variants.forEach((productVariant) => {
                // let total_percent_discount = 0;
                // let total_flat_discount = 0;
                let discount_amount = 0;
                let discount_type = '';
                // const discount_description = [];

                // const startDate = moment(productVariant.discount_start_date).format('YYYY-MM-DD HH:mm:ss');
                // const endDate = moment(productVariant.discount_end_date).format('YYYY-MM-DD HH:mm:ss');
                
                // if (currentDate >= startDate && currentDate <= endDate) {
                //     discount_description.push(`Discount: ${productVariant.discount_type === ProductConstant.PRODUCT_DISCOUNT_PERCENT ?  `${productVariant.discount}%` : `${productVariant.discount}`}`);
                //     const productPercentDiscount = productVariant.discount_type ===  ProductConstant.PRODUCT_DISCOUNT_PERCENT ? productVariant.discount : 0;
                //     const productFlatDiscount = productVariant.discount_type ===  ProductConstant.PRODUCT_DISCOUNT_FLAT ? productVariant.discount : 0;

                //     total_percent_discount += productPercentDiscount;
                //     total_flat_discount += productFlatDiscount; 
                // }

                // No need to check start end date
                if (product.promotion) {
                    // discount_description.push(`${product.promotion.title}: ${product.promotion.dataValues.discount_type === ProductConstant.PRODUCT_DISCOUNT_PERCENT ?  `${product.promotion.discount_amount}%` : `${product.promotion.discount_amount}`}`);

                    // total_percent_discount += product.promotion.dataValues.discount_type === ProductConstant.PRODUCT_DISCOUNT_PERCENT ? product.promotion.dataValues.discount_amount : 0;
                    // total_flat_discount +=  product.promotion.dataValues.discount_type === ProductConstant.PRODUCT_DISCOUNT_FLAT ? product.promotion.dataValues.discount_amount : 0;

                    // const total_percent_discount_amount = ((productVariant.sell_price * total_percent_discount) / 100);
                    // const total_flat_discount_amount = (productVariant.sell_price - (productVariant.sell_price - total_flat_discount));
                    // discount_amount = total_percent_discount_amount + total_flat_discount_amount;
                    discount_type = product.promotion.discount_type;
                    discount_amount = product.promotion.discount_amount;
                }
                productVariant.dataValues.discount_type = discount_type;
                productVariant.dataValues.discount_price = discount_amount;

                // const total_percent_discount_amount = ((productVariant.sell_price * total_percent_discount) / 100);
                // const total_flat_discount_amount = (productVariant.sell_price - (productVariant.sell_price - total_flat_discount));
                // const discount_amount = total_percent_discount_amount + total_flat_discount_amount;
                
                // productVariant.dataValues.total_percent_discount = total_percent_discount;
                // productVariant.dataValues.total_flat_discount = total_flat_discount;
                // productVariant.dataValues.discount_price = discount_amount;
                // productVariant.dataValues.discount_description = discount_description;
                // delete product.dataValues.promotions;
            });
        }
        
        return product;
    }
};

module.exports = discountCalculationService;