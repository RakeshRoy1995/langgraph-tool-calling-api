'use strict';
const { Model } = require('sequelize');


module.exports = (sequelize, DataTypes) => {
    class ProductAdditionalInfo extends Model {
        /**
         * Helper method for defining associations.
         */
        static associate({ Product, AdditionalInfo }) {
            this.belongsTo(Product, {
                foreignKey: 'product_id',
                as: 'product'
            });

            this.belongsTo(AdditionalInfo, {
                foreignKey: 'additional_info_id',
                as: 'additional_info'
            });
        }
    }

    ProductAdditionalInfo.init({
        product_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        additional_info_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        }
    }, {
        sequelize,
        tableName: 'product_additional_info',
        modelName: 'ProductAdditionalInfo',
        timestamps: false // No created_at / updated_at in migration
    });

    return ProductAdditionalInfo;
};