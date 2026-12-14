'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductVariant extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Product, ProductVariantAttributeValue, ProductPackage, Stock, AttributeValue, ProductVarI18n }) {
            // define association here
            this.belongsToMany(ProductPackage, { foreignKey: 'product_variant_id', through: 'product_package_product_variant', as: 'products' });
            this.belongsTo(Product, { foreignKey: 'product_id', as: 'productDetails' });
            this.hasMany(ProductVariantAttributeValue, { foreignKey: 'product_variant_id', as: 'pva' });
            this.hasMany(Stock, { foreignKey: 'product_variant_id', as: 'stocks' });
            this.hasMany(Stock, { foreignKey: 'product_variant_id', as: 'store_stocks' });
            this.belongsToMany(AttributeValue, { foreignKey: 'product_variant_id', through: 'product_variant_attribute_values', as: 'attribute_value' });
            this.hasMany(ProductVarI18n, { foreignKey: 'product_var_id', as: 'product_var_i18n_data' });
            this.hasOne(ProductVarI18n, { foreignKey: 'product_var_id', as: 'i18n' });
        }
    }
    ProductVariant.init({
        product_id: DataTypes.INTEGER,
        title: DataTypes.STRING,
        type: DataTypes.STRING,
        sku: DataTypes.STRING,
        sell_price: DataTypes.DOUBLE,
        sell_price_aed: DataTypes.DOUBLE,
        sell_price_usd: DataTypes.DOUBLE,
        cost_price: DataTypes.DOUBLE,
        stock: DataTypes.INTEGER,
        stock_warning: DataTypes.INTEGER,
        barcode: DataTypes.STRING,
        purchase_order: DataTypes.INTEGER,
        discount: DataTypes.INTEGER,
        discount_type: DataTypes.STRING,
        discount_start_date: DataTypes.DATE,
        discount_end_date: DataTypes.DATE,
        status: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE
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
        tableName: 'product_variants',
        modelName: 'ProductVariant',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',

    });
    return ProductVariant;
};