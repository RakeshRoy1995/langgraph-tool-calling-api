'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductSpecI18n extends Model {
        static associate({ Language, ProductSpecifications }) {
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
            this.belongsTo(ProductSpecifications, {
                foreignKey: 'product_spec_id',
                as: 'product_details',
            });
        }
    }
    ProductSpecI18n.init(
        {
            language_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            language_code: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            product_spec_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            details: DataTypes.STRING,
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
            tableName: 'product_spec_i18n',
            modelName: 'ProductSpecI18n',
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
            // timestamps: true
        }
    );
    return ProductSpecI18n;
};