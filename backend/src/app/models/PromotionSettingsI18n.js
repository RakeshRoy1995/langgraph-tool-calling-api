'use strict';
const {
  Model
} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class PromotionSettingsI18n extends Model {
    /**
     * Associations
     */
    static associate({ Language, PromotionSetting }) {
      this.belongsTo(Language, {
        foreignKey: 'language_id',
        as: 'language_details',
      });

      this.belongsTo(Language, {
        foreignKey: 'language_code',
        targetKey: 'code',
        as: 'language_by_code',
      });

      this.belongsTo(PromotionSetting, {
        foreignKey: 'promotion_settings_id',
        as: 'promotion_setting',
      });
    }
  }

  PromotionSettingsI18n.init({
    promotion_settings_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    language_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    language_code: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    discount_amount: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    coupon_code: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    min_purchase_amount: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    max_discount_amount: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    item_discount_limit_amount: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    discount_limit_amount: {
      type: DataTypes.STRING,
      allowNull: true,
    },

  }, {
    sequelize,
    tableName: 'promotion_settings_i18n',
    modelName: 'PromotionSettingsI18n',
    underscored: true,
    paranoid: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    deletedAt: 'deleted_at'
  });

  return PromotionSettingsI18n;
};
