'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class PromotionSetting extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Attachment, Product, PromotionSettingsI18n, Website, PromotionSettingsWebsite }) {
            this.belongsTo(Attachment, { foreignKey: 'attachment_id', as: 'attachment' });
            // this.belongsTo(Product, { foreignKey: 'promotion_type_ids', targetKey: 'id' });
            this.hasMany(Product, { foreignKey: 'promotion_id', targetKey: 'id' });
            // this.hasMany(PromotionSettingsI18n, { foreignKey: 'promotion_settings_id', as: "promotion_settings_i18n_data" });
            this.hasMany(PromotionSettingsI18n, { foreignKey: 'promotion_settings_id', as: 'prom_s_i18n' });
            this.belongsTo(Website, { foreignKey: 'website_id', as: 'website' });
            this.belongsToMany(Website, {
                through: PromotionSettingsWebsite,
                foreignKey: 'promotion_setting_id',
                otherKey: 'website_id',
                as: 'websites'
            });
        }
    }

    PromotionSetting.init({
        title: DataTypes.STRING,
        user_type: DataTypes.STRING,
        applicable_for: DataTypes.STRING,
        promotion_type: DataTypes.STRING,
        promotion_type_ids: DataTypes.ARRAY(DataTypes.INTEGER),
        promotion_adjustment: DataTypes.STRING,
        discount_type: DataTypes.STRING,
        amount_type: DataTypes.STRING,
        discount_amount: DataTypes.DOUBLE,
        payment_method_ids: DataTypes.ARRAY(DataTypes.INTEGER),
        show_in_web: DataTypes.BOOLEAN,
        is_default: DataTypes.BOOLEAN,
        is_readonly: DataTypes.BOOLEAN,
        is_loyalty_applicable: DataTypes.BOOLEAN,
        coupon_code: DataTypes.STRING,
        min_purchase_amount: DataTypes.DOUBLE,
        max_discount_amount: DataTypes.DOUBLE,
        attachment_id: DataTypes.INTEGER,
        website_id: DataTypes.INTEGER,
        start_date: DataTypes.DATE,
        end_date: DataTypes.DATE,
        status: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE,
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
        tableName: 'promotion_settings',
        modelName: 'PromotionSetting',
        paranoid: true, // Use for Soft-Delete
        createdAt: 'created_at', // For overwritting defauly syntax 'CreatedAt'
        updatedAt: 'updated_at', // For overwritting defauly syntax 'updatedAt'
        deletedAt: 'deleted_at', // For overwritting defauly syntax 'deleted_at'
    });

    return PromotionSetting;
};
