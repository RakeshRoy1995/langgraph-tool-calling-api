'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class InventoryCategory extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ VatConfig }) {
            this.belongsToMany(VatConfig, { foreignKey: 'inv_category_id', sourceKey: 'id', through: 'vat_inv_categories', as: 'vatInvCategories' });
        }
    }
    InventoryCategory.init(
        {
            title: DataTypes.STRING,
            description: DataTypes.TEXT,
            status: DataTypes.STRING,
            sequence: DataTypes.INTEGER,
            parent_id: DataTypes.INTEGER,
            path_name: DataTypes.STRING,
            path_id: DataTypes.STRING,
            slug: DataTypes.STRING,
            created_at: DataTypes.DATE,
            updated_at: DataTypes.DATE,
            deleted_at: DataTypes.DATE
        },
        {
            sequelize,
            paranoid: true,
            tableName: 'inventory_categories',
            modelName: 'InventoryCategory',
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
        }
    );

    return InventoryCategory;
};