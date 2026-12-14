'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class VatInvCategory extends Model {
        /**
		 * Helper method for defining associations.
		 * This method is not a part of Sequelize lifecycle.
		 * The `models/index` file will call this method automatically.
		 */
        static associate({ VatConfig }) {
            this.belongsTo(VatConfig, { foreignKey: 'vat_id', as: 'cat_vat_configs' });
            // this.belongsTo(VatConfig, { foreignKey: 'vat_id', as: 'vatConfigs' })
            // this.belongsTo(InventoryCategory, { foreignKey: 'inv_category_id', as: 'inventoryCategories' })
        }
    }

    VatInvCategory.init({
        vat_id: DataTypes.INTEGER,
        inv_category_id: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE,
    }, {
        sequelize,
        paranoid: true,
        tableName: 'vat_inv_categories',
        modelName: 'VatInvCategory',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });

    return VatInvCategory;
};