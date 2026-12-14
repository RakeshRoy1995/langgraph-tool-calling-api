'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class VatConfig extends Model {
        /**
		 * Helper method for defining associations.
		 * This method is not a part of Sequelize lifecycle.
		 * The `models/index` file will call this method automatically.
		 */
        static associate({ Currency, Product, InventoryCategory }) {
            this.belongsTo(Currency, { foreignKey: 'currency_id', as: 'currency' });
            this.belongsToMany(Product, { foreignKey: 'vat_id', through: 'vat_products', as: 'vatProducts' });
            this.belongsToMany(InventoryCategory, { foreignKey: 'vat_id', through: 'vat_inv_categories', as: 'vatInvCategories' });
        }
    }

    VatConfig.init({
        title: DataTypes.STRING,
        invoice_label: DataTypes.STRING,
        computation_type: DataTypes.STRING,
        amount: DataTypes.DOUBLE,
        currency_id: DataTypes.INTEGER,
        currency_code: DataTypes.STRING,
        is_active: DataTypes.BOOLEAN,
        sequence: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        created_by: DataTypes.JSON,
        updated_at: DataTypes.DATE,
        updated_by: DataTypes.JSON,
        deleted_at: DataTypes.DATE,
    }, {
        sequelize,
        paranoid: true,
        tableName: 'vat_configs',
        modelName: 'VatConfig',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });

    return VatConfig;
};