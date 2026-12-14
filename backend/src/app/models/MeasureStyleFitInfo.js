'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MeasureStyleFitInfo extends Model {
    static associate(models) {
        MeasureStyleFitInfo.belongsTo(models.StyleFit, {
            foreignKey: 'style_fit_id',
        });

        MeasureStyleFitInfo.belongsTo(models.MeasureGuide, {
            foreignKey: 'measure_guide_id',
        });
    }

  }

  MeasureStyleFitInfo.init(
    {
      style_fit_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
      },

      measure_guide_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
      },
    },
    {
      sequelize,
      tableName: 'measure_style_fit_info',
      modelName: 'MeasureStyleFitInfo',
      timestamps: false,   // ✅ no created_at / updated_at
      paranoid: false,     // ✅ no soft delete
    }
  );

  return MeasureStyleFitInfo;
};
