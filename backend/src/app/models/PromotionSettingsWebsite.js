'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class PromotionSettingsWebsite extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Website, PromotionSetting }) {
            this.belongsTo(Website, { foreignKey: 'website_id', as: 'websites' });
            this.belongsTo(PromotionSetting, { foreignKey: 'promotion_setting_id', as: 'promotion_settings' });
        }
    }
    PromotionSettingsWebsite.init({
        promotion_setting_id: DataTypes.INTEGER,
        website_id: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE
    }, {
        sequelize,
        tableName: 'promotion_settings_websites',
        modelName: 'PromotionSettingsWebsite',
        createdAt: 'created_at', // For overwritting defauly syntax 'CreatedAt'
        updatedAt: 'updated_at', // For overwritting defauly syntax 'updatedAt'
    });
    return PromotionSettingsWebsite;
};