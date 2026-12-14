'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class AttributeValue extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Attribute, ProductVariant, AttributeValueI18n }) {
            // define association here
            this.belongsTo(Attribute, { foreignKey: 'attribute_id', as: 'attribute' });
            this.belongsToMany(ProductVariant, { foreignKey: 'attribute_value_id', through: 'product_variant_attribute_values', as: 'product_variants' });
            this.hasMany(AttributeValueI18n, { foreignKey: 'attribute_values_id', as: 'attribute_value_i18n_data' });
            this.hasMany(AttributeValueI18n, { foreignKey: 'attribute_values_id', as: 'attr_v_i18n' });
            this.hasOne(AttributeValueI18n, { foreignKey: 'attribute_values_id', as: 'attr_value_i18n' });
        }
    }
    AttributeValue.init({
        attribute_id: DataTypes.INTEGER,
        value: DataTypes.STRING,
        color_code: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
        status: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE
    }, {
        scopes: {
            attribute: {
                include: [
                    {
                        model: sequelize.define('Attribute'),
                        as: 'attributes',
                        attributes: ['Attribute.id', 'title', 'sequence', 'status', 'created_at', 'updated_at']
                    }
                ]
            }
        },
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: false,
        deletedAt: 'deleted_at',
        tableName: 'attribute_values',
        modelName: 'AttributeValue',
        timestamps: true
    });
    return AttributeValue;
};