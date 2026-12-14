'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Attribute extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ AttributeValue, AttributeI18n, ProductVariantAttributeValue }) {
            // define association here
            this.hasMany(AttributeValue, { foreignKey: 'attribute_id', as: 'attribute_values' });
            this.hasMany(AttributeI18n, { foreignKey: 'attributes_id', as: 'attribute_i18n_data' });
            this.hasMany(AttributeI18n, { foreignKey: 'attributes_id', as: 'att_i18n' });
            this.hasOne(AttributeI18n, { foreignKey: 'attributes_id', as: 'attribute_i18n' });
            this.hasMany(ProductVariantAttributeValue, { foreignKey: 'attribute_id', as: 'pva_val' });
        }
    }
    Attribute.init({
        title: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
        status: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE
    }, {
        scopes: {
            attribute_values: {
                include: [
                    {
                        model: sequelize.define('AttributeValue'),
                        as: 'attribute_values',
                        attributes: ['AttributeValue.id', 'attribute_id', 'value', 'color_code', 'sequence', 'status', 'created_at', 'updated_at']
                    }
                ]
            }
        },
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: false,
        deletedAt: 'deleted_at',
        tableName: 'attributes',
        modelName: 'Attribute',
        timestamps: true
    });
    return Attribute;
};
