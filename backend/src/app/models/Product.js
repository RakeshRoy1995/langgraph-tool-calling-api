'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Product extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Product,ProductTag, Category, Brand, Unit, Addon, ProductPackage, Tag, ProductVariant, ProductAttachmentDetails, AdditionalInfo, ProductSpecifications, Stock, AdditionalCharge, ProductStyleColors, PromotionSetting, ProductCategorySequence, ProductBreadcrumbCategories, ProductCategory, ProductPromotionSetting, StyleFit, Website, VatConfig, VatProduct, InventoryCategory, ProductI18n }) {
            // define association here
            this.belongsToMany(Addon, { foreignKey: 'product_id', through: 'product_addon', as: 'addons' });
            this.belongsToMany(Product, { foreignKey: 'product_id', through: 'addon_products', as: 'addonProducts' });
            this.belongsToMany(Product, { foreignKey: 'product_id', through: 'connecting_products', as: 'connectingProducts' });
            this.belongsToMany(Product, { foreignKey: 'product_id', through: 'product_color_variants', otherKey: 'product_color_variant_id', as: 'cv' });
            this.belongsToMany(Product, { foreignKey: 'product_id', through: 'product_color_variants', as: 'productColorVariants' });
            this.belongsToMany(Product, { foreignKey: 'product_id', through: 'gift_products', as: 'giftProducts' });

            // Rename:
            // this.belongsToMany(Category, { foreignKey: 'product_id', through: 'product_categories', as: 'categories' });
            this.hasMany(ProductCategory, { foreignKey: 'product_id', as: 'product_categories' });
            this.belongsToMany(Category, { foreignKey: 'product_id', through: 'product_category_sequences', as: 'categories' });
            this.hasMany(ProductCategorySequence, { foreignKey: 'product_id', as: 'product_category_sequences' });
            this.hasMany(ProductBreadcrumbCategories, { foreignKey: 'product_id', as: 'product_breadcrumb_categories' });

            this.belongsToMany(ProductPackage, { foreignKey: 'product_id', through: 'product_package_product', as: 'products' });
            this.belongsToMany(Tag, { foreignKey: 'product_id', through: 'product_tags', as: 'productTags' });

            this.belongsTo(Brand, { foreignKey: 'brand_id', as: 'brand' });
            this.belongsTo(Unit, { foreignKey: 'unit_id', as: 'unit' });
            this.belongsTo(ProductStyleColors, { foreignKey: 'style_color_id', as: 'productStyleColor' });

            this.hasMany(ProductVariant, { foreignKey: 'product_id', as: 'product_variants' });
            this.hasMany(ProductAttachmentDetails, { foreignKey: 'product_id', as: 'attach_details' });
            this.hasMany(ProductSpecifications, { foreignKey: 'product_id', as: 'productSpecifications' });
            this.hasMany(Stock, { foreignKey: 'product_id', as: 'stocks' });
            this.belongsToMany(AdditionalCharge, { foreignKey: 'product_id', through: 'product_additional_charges', as: 'productAdditionalCharges' });
            // this.belongsTo(Category, { foreignKey: 'inventory_category_id', as: 'inventoryCategory' });
            this.hasMany(PromotionSetting, { foreignKey: 'promotion_type_ids', sourceKey: 'id', as: 'promotions' });
            this.belongsTo(PromotionSetting, { foreignKey: 'promotion_id', sourceKey: 'id', as: 'promotion' });
            this.hasOne(ProductPromotionSetting, {
                foreignKey: 'product_id',
                as: 'promotion_details',
                through: 'promotion_settings',
                scope: {
                    is_latest: true
                }
            });
            this.belongsTo(StyleFit, { foreignKey: 'style_fit_id', as: 'style_fit' });
            this.belongsToMany(Website, { foreignKey: 'product_id', through: 'website_products', as: 'websites' });
            this.hasMany(VatProduct, { foreignKey: 'product_id', as: 'vats' });
            // this.hasMany(ProductAdditionalInfo, { foreignKey: 'product_id', as: 'additional_infos' });
            this.belongsTo(InventoryCategory, { foreignKey: 'inventory_category_id', as: 'inventoryCategory' });
            this.hasMany(ProductI18n, { foreignKey: 'product_id', as: 'product_i18n_data' });
            this.hasMany(ProductI18n, { foreignKey: 'product_id', as: 'pro_i18n' });
            this.hasOne(ProductI18n, { foreignKey: 'product_id', as: 'product_i18n' });
            this.hasOne(ProductI18n, { foreignKey: 'product_id', as: 'i18n' });
            this.belongsToMany(AdditionalInfo, {
                foreignKey: 'product_id',
                through: 'product_additional_info',
                as: 'additional_infos',
                timestamps: false
            });
            this.belongsToMany(Tag, {
                through: ProductTag,
                foreignKey: 'product_id',
                as: 'tags',
            });
            // this.belongsToMany(VatConfig, { foreignKey: 'product_id', through: 'vat_products', as: 'vats' });
        }
    }
    Product.init({
        product_type: DataTypes.STRING,
        title: DataTypes.STRING,
        description: DataTypes.TEXT,
        details: DataTypes.TEXT,
        purchase_description: DataTypes.TEXT,
        product_code: DataTypes.STRING,
        variant_type: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
        brand_id: DataTypes.INTEGER,
        unit_id: DataTypes.INTEGER,
        style_color_id: DataTypes.INTEGER,
        style_fit_id: DataTypes.INTEGER,
        slug: DataTypes.STRING,
        video_link: DataTypes.STRING,
        external_link: DataTypes.TEXT,
        external_link_btn: DataTypes.STRING,
        meta_title: DataTypes.STRING,
        meta_tags: DataTypes.STRING,
        meta_description: DataTypes.TEXT,
        is_free: DataTypes.BOOLEAN,
        is_addon: DataTypes.BOOLEAN,
        min_price: DataTypes.DOUBLE,
        max_price: DataTypes.DOUBLE,
        is_cod: DataTypes.BOOLEAN,
        is_refundable: DataTypes.BOOLEAN,
        is_featured: DataTypes.BOOLEAN,
        loyalty_status: DataTypes.BOOLEAN,
        inventory_category_id: DataTypes.INTEGER,
        is_dropship: DataTypes.BOOLEAN,
        promotion_id: DataTypes.INTEGER,
        weight: DataTypes.DOUBLE,
        discount_amount: DataTypes.DOUBLE,
        allow_partial_payment: DataTypes.BOOLEAN,
        status: DataTypes.STRING,
        size_guide: DataTypes.STRING,
        vat_applicable_for: DataTypes.STRING,
        variant_options: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        defaultScope: {
            attributes: {
                exclude: ['created_at', 'updated_at', 'deleted_at']
            }
        },
        scopes: {
            defaultScope: {},
            exclude: {
                attributes: {
                    exclude: ['created_at', 'updated_at', 'deleted_at']
                },
            },
        },
        sequelize,
        paranoid: true,
        tableName: 'products',
        modelName: 'Product',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        // timestamps: false
    });

    return Product;
};
