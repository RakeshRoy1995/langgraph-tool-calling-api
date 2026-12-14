'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductVariantI18n extends Model {
        static associate({ Language, ProductVariant }) {
            // Foreign key to languages.id
            this.belongsTo(Language, {
                foreignKey: 'language_id',
                as: 'language_details',
            });

            // Foreign key to languages.code
            this.belongsTo(Language, {
                foreignKey: 'language_code',
                targetKey: 'code',
                as: 'language_by_code',
            });

            // Foreign key to product_variants.id
            this.belongsTo(ProductVariant, {
                foreignKey: 'product_var_id',
                as: 'product_variant',
            });
        }
    }
    ProductVariantI18n.init({
        language_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        language_code: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        product_var_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        title: DataTypes.STRING,
        sell_price: DataTypes.STRING,
        cost_price: DataTypes.STRING,
        whole_sale_price: DataTypes.STRING,
        location: DataTypes.STRING,
        purchase_order: DataTypes.STRING,
        discount: DataTypes.STRING,
        discount_start_date: DataTypes.DATE,
        discount_end_date: DataTypes.DATE,
        vat: DataTypes.DOUBLE,
        tax: DataTypes.DOUBLE,
        sell_price_aed: DataTypes.STRING,
        cost_price_aed: DataTypes.STRING,
        whole_sale_price_aed: DataTypes.STRING,
        sell_price_usd: DataTypes.STRING,
        cost_price_usd: DataTypes.STRING,
        whole_sale_price_usd: DataTypes.STRING,

        credit_amount_bdt: DataTypes.STRING,
        credit_amount_aed: DataTypes.STRING,
        credit_amount_usd: DataTypes.STRING,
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
        tableName: 'product_var_i18n',
        modelName: 'ProductVarI18n',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',

    });
    return ProductVariantI18n;
};