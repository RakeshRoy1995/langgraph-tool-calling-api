'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductPromotionSetting extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Product, PromotionSetting }) {
            this.belongsTo(Product, { foreignKey: 'product_id', as: 'products' });
            this.belongsTo(PromotionSetting, { foreignKey: 'promotion_setting_id', as: 'promotion_settings' });
        }
    }
    ProductPromotionSetting.init({
        promotion_setting_id: DataTypes.INTEGER,
        product_id: DataTypes.INTEGER,
        sequence: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        tableName: 'product_promotion_settings',
        modelName: 'ProductPromotionSetting',
        paranoid: true, // Use for Soft-Delete
        createdAt: 'created_at', // For overwritting defauly syntax 'CreatedAt'
        updatedAt: 'updated_at', // For overwritting defauly syntax 'updatedAt'
        deletedAt: 'deleted_at', // For overwritting defauly syntax 'deleted_at'
    });
    return ProductPromotionSetting;
};