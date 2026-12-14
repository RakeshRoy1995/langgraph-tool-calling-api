'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class VatProduct extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ VatConfig, Product }) {
            this.belongsTo(VatConfig, { foreignKey: 'vat_id', as: 'vat_configs' });
            // this.belongsTo(Product, { foreignKey: 'product_id', as: 'products' })
        }
    }

    VatProduct.init({
        vat_id: DataTypes.INTEGER,
        product_id: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE,
    }, {
        sequelize,
        paranoid: true,
        tableName: 'vat_products',
        modelName: 'VatProduct',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });

    return VatProduct;
};