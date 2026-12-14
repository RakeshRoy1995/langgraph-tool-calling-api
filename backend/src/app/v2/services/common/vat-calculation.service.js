'use strict';

const MathService = require('./math.service');

/**
 * Resolve the product-level `vat` object and stamp the request's VAT context onto the
 * product. Extracted verbatim from the original calculateProductVat so every caller
 * resolves VAT identically.
 *
 * @returns {{ vat_config_type: string|null, is_vat_applicable: boolean }}
 */
const resolveProductVat = (product, website, req) => {
    product.vat = null;

    let vat_config_type = req.vat_config_type || null;
    let is_vat_applicable = req.is_vat_applicable || false;

    // From Website
    const appCode = website?.slug;
    let websiteVat;
    if (is_vat_applicable) {
        websiteVat = product.websites.filter(website => website.slug === appCode).find(website => {
            return website?.vat;
        });
        if (websiteVat) product.vat = { ...websiteVat.vat,  vat_config_type: vat_config_type }

        // From INV Category    
        const inventoryCategoryVat = product?.inventoryCategory?.vatInvCategories.find(vat => {
            return vat;
        });
        if (inventoryCategoryVat) product.vat = { ...inventoryCategoryVat, vat_config_type: vat_config_type };

        // From Product
        if (product?.vats?.length > 0){
            product.vat = { ...product.vats[0]?.vat_configs, vat_config_type: vat_config_type };
        }
        if (!product.vat) {
            product.vat = {
                vat_config_type: vat_config_type || 'include_vat',
                amount: 0,
            }
        }
    }

    if (product.vats) delete product.vats;

    product.is_vat_applicable = is_vat_applicable;
    product.vat_config_type = vat_config_type;

    return { vat_config_type, is_vat_applicable };
};

/**
 * Price one variant: promotion discount, then VAT. Extracted verbatim from the original
 * per-variant loop body so the variants endpoint and the legacy callers cannot drift.
 */
const applyVariantPricing = (product, variant, vat_config_type, is_vat_applicable) => {
    const discountAmount = product.promotion ? productPromotionDiscount(variant, product.promotion) : 0;
    // rc-dev commits aa38088 / 36da649 swapped the flat/fixed semantics so that
    // productPromotionDiscount ALWAYS returns a discount amount (never a final price).
    // The old `if (discount_type === 'fixed')` special case is therefore gone -- keeping it
    // would double-apply the swap and yield the discount instead of the price.
    const productPriceWithDiscount = MathService.formatNumber((variant.sell_price - discountAmount), 2, 2);
    variant.discount_amount = discountAmount;
    variant.product_price_after_discount = productPriceWithDiscount;

    // Calculate Vat Amount
    if (product.vat_applicable_for === 'all' || product.vat_applicable_for === 'website') {
        const { vatAmount, sellPrice } = calculateVatAmount(product.vat, variant, productPriceWithDiscount, vat_config_type, is_vat_applicable);
        if (product?.vat?.vat_config_type === 'include_vat_breakdown' || product?.vat?.vat_config_type === 'exclude_vat') {
            variant.vat_amount = vatAmount;
            variant.sell_price_without_vat = sellPrice;
        } else {
            variant.vat_amount = 0;
            variant.sell_price_with_vat = sellPrice;
        }
    } else {
        if (product?.vat?.vat_config_type === 'include_vat_breakdown' || product?.vat?.vat_config_type === 'exclude_vat') {
            variant.vat_amount = 0;
            variant.sell_price_without_vat = productPriceWithDiscount;
        } else {
            variant.vat_amount = 0;
            variant.sell_price_with_vat = productPriceWithDiscount;
        }
    }

    return discountAmount;
};

/**
 * Legacy: resolve VAT + price every variant in place.
 *
 * Still used by v1 `getOne` and by v2 `recentlyViewedProducts` (both of which return
 * `product_variants`), so its behaviour is deliberately unchanged.
 */
const calculateProductVat = async (product, website, req) => {
    if (!product) return null;

    const { vat_config_type, is_vat_applicable } = resolveProductVat(product, website, req);

    product?.product_variants?.forEach((variant, index) => {
        const discountAmount = applyVariantPricing(product, variant, vat_config_type, is_vat_applicable);
        if (index === 0) product.discount_amount = discountAmount;
    });

    return product;
};

/**
 * `GET /v2/products/:slug/variants` -- resolve VAT + price every variant.
 *
 * Identical maths to calculateProductVat; named separately because the variants endpoint
 * is the only caller that *needs* the variant array, and the legacy function's other
 * callers must stay untouched.
 */
const calculateProductVariantsVat = async (product, website, req) => {
    if (!product) return null;

    const { vat_config_type, is_vat_applicable } = resolveProductVat(product, website, req);

    product?.product_variants?.forEach((variant, index) => {
        const discountAmount = applyVariantPricing(product, variant, vat_config_type, is_vat_applicable);
        if (index === 0) product.discount_amount = discountAmount;
    });

    return product;
};

/**
 * `GET /v2/products/:slug` (light) -- resolve VAT + price the product's `min_price`.
 *
 * The detail payload no longer carries variants, so the above-the-fold price is derived
 * from the cheapest sellable variant instead of variants[0]. Reuses applyVariantPricing
 * against a variant-shaped stand-in so the arithmetic (and its rounding) cannot drift
 * from the per-variant path.
 */
const calculateMinPriceVat = async (product, website, req) => {
    if (!product) return null;

    const { vat_config_type, is_vat_applicable } = resolveProductVat(product, website, req);

    const minPrice = product.min_price;
    if (minPrice === null || minPrice === undefined) {
        // No sellable variant in this currency. The EXISTS guard in the repository should
        // have 404'd before this point; keep the keys present and null rather than absent
        // so the response shape stays stable.
        product.min_price_after_discount = null;
        product.min_price_vat_amount = null;
        return product;
    }

    // Variant-shaped stand-in: applyVariantPricing (and calculateVatAmount through it)
    // reads `sell_price` and writes back `product_price_after_discount`.
    const minPriceVariant = { sell_price: minPrice };
    const discountAmount = applyVariantPricing(product, minPriceVariant, vat_config_type, is_vat_applicable);

    // discount_amount now describes the SAME variant as the displayed price. The legacy
    // payload took this from variants[0], which could describe a different one.
    product.discount_amount = discountAmount;
    product.min_price_after_discount = minPriceVariant.product_price_after_discount;
    product.min_price_vat_amount = minPriceVariant.vat_amount;
    if ('sell_price_without_vat' in minPriceVariant) {
        product.min_price_without_vat = minPriceVariant.sell_price_without_vat;
    } else {
        product.min_price_with_vat = minPriceVariant.sell_price_with_vat;
    }

    return product;
};

const  productPromotionDiscount = (variant, promotion) => {
    if (!promotion) return 0;
    if (promotion?.discount_type === 'percent') {
        return ((variant.sell_price * promotion.discount_amount) / 100);
    } else if (promotion?.discount_type === 'flat') {
        return promotion.discount_amount;
    } else if (promotion?.discount_type === 'fixed') {
        return variant.sell_price - promotion.discount_amount;
    } else {
        return 0;
    }
}

const calculateVatAmount = (vat, product_variant, productPriceWithDiscount, vat_config_type, is_vat_applicable) => {
    let vatAmount = 0;
    let sellPrice = 0;    
    
    if (vat_config_type === 'include_vat_breakdown' && is_vat_applicable) {
        const productPrice = MathService.formatNumber(productPriceWithDiscount / (1 + (vat.amount / 100)));
        sellPrice = productPrice;
        vatAmount = MathService.formatNumber((product_variant.product_price_after_discount  - productPrice), 2, 2);
    } else if (vat_config_type === 'exclude_vat' && is_vat_applicable) {
        vatAmount = MathService.formatNumber(((productPriceWithDiscount * vat.amount) / 100), 2, 2);
        sellPrice = MathService.formatNumber(productPriceWithDiscount);
    } else {
        sellPrice = productPriceWithDiscount;
    }
    
    return { vatAmount, sellPrice };
}

module.exports = {
    calculateProductVat,
    calculateProductVariantsVat,
    calculateMinPriceVat,
    resolveProductVat,
    productPromotionDiscount
};
