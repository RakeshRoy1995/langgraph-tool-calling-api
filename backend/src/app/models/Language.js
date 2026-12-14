'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Language extends Model {
        static associate({ ProductI18n, SpecificationI18n, ProductSpecI18n, ProductVarI18n, AttributeI18n, AttributeValueI18n, CategoryI18n }) {
            // define association here
            this.hasMany(ProductI18n, { foreignKey: 'language_id', as: 'product_i18n' });
            this.hasMany(SpecificationI18n, { foreignKey: 'language_id', as: 'specification_i18n' });
            this.hasMany(ProductSpecI18n, { foreignKey: 'language_id', as: 'product_spec_i18n' });
            this.hasMany(ProductVarI18n, { foreignKey: 'language_id', as: 'product_variant_i18n' });
            this.hasMany(AttributeValueI18n, { foreignKey: 'language_id', as: 'attribute_value_i18n' });
            this.hasMany(AttributeI18n, { foreignKey: 'language_id', as: 'attribute_i18n' });
            this.hasMany(CategoryI18n, { foreignKey: 'language_id', as: 'cat_i18n' });
        }
    }
    Language.init({
        id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            autoIncrement: true,
            primaryKey: true
        },
        code: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: 'en'
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
            defaultValue: 'English'
        },
        is_translate: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        },
        is_default: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false
        },
        is_rtl: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false
        },
        sequence: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        created_at: {
            allowNull: false,
            defaultValue: DataTypes.NOW,
            type: DataTypes.DATE
        },
        created_by: {
            allowNull: true,
            type: 'json'
        },
        updated_at: {
            allowNull: false,
            defaultValue: DataTypes.NOW,
            type: DataTypes.DATE
        },
        updated_by: {
            allowNull: true,
            type: 'json'
        },
        deleted_at: {
            allowNull: true,
            type: DataTypes.DATE
        },
        deleted_by: {
            allowNull: true,
            type: 'json'
        },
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
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        tableName: 'languages',
        modelName: 'Language',
        timestamps: true
    });
    return Language;
};
