'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MeasureGuideI18n extends Model {
    // associations can be added later
    static associate(models) {
      MeasureGuideI18n.belongsTo(models.MeasureGuide, {
        foreignKey: 'measure_guide_id',
      });
    }
  }

  MeasureGuideI18n.init(
    {
      measure_guide_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      language_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      language_code: {
        type: DataTypes.STRING(10),
        allowNull: false,
      },

      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      value: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      created_at: {
        type: DataTypes.DATE,
      },

      updated_at: {
        type: DataTypes.DATE,
      },

      deleted_at: {
        type: DataTypes.DATE,
      },
    },
    {
      sequelize,
      paranoid: true,
      tableName: 'measure_guide_i18n',
      modelName: 'MeasureGuideI18n',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      deletedAt: 'deleted_at',
    }
  );

  return MeasureGuideI18n;
};
