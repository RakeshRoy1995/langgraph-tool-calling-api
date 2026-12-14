'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductVariantAttributeValue extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ ProductVariant, Attribute, AttributeValue }) {
            // define association here
            this.belongsTo(ProductVariant, { foreignKey: 'product_variant_id', as: 'productVariants' });
            this.belongsTo(Attribute, { foreignKey: 'attribute_id', as: 'attribute' });
            this.belongsTo(AttributeValue, { foreignKey: 'attribute_value_id', as: 'attribute_value' });
            this.belongsTo(AttributeValue, { foreignKey: 'attribute_value_id', as: 'attr_v' });
        }
    }
    ProductVariantAttributeValue.init({
        product_variant_id: DataTypes.INTEGER,
        attribute_id: DataTypes.INTEGER,
        attribute_value_id: DataTypes.INTEGER,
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
        tableName: 'product_variant_attribute_values',
        modelName: 'ProductVariantAttributeValue',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });
    return ProductVariantAttributeValue;
};