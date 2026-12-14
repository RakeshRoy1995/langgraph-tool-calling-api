'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class ProductI18n extends Model {
        static associate({ Language, Product }) {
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

            // Foreign key to brands.id
            this.belongsTo(Product, {
                foreignKey: 'product_id',
                as: 'product_details',
            });
        }
    }

    ProductI18n.init(
        {
            language_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            language_code: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            product_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            title: DataTypes.STRING,
            description: DataTypes.TEXT,
            details: DataTypes.TEXT,
            purchase_description: DataTypes.TEXT,
            slug: DataTypes.STRING,
            meta_title: DataTypes.STRING,
            meta_tags: DataTypes.STRING,
            meta_description: DataTypes.TEXT,
            // min_price: DataTypes.STRING,
            // max_price: DataTypes.STRING,
            // weight: DataTypes.STRING,
            // discount_amount: DataTypes.STRING,
            created_at: DataTypes.DATE,
            updated_at: DataTypes.DATE,
            deleted_at: DataTypes.DATE
        },
        {
            defaultScope: {
                attributes: {
                    exclude: ['deleted_at']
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
            tableName: 'product_i18n',
            modelName: 'ProductI18n',
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
            // timestamps: true
        }
    );

    return ProductI18n;
};
