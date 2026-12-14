'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MeasureGuide extends Model {
    // associations can be added later
    static associate(models) {
        MeasureGuide.belongsToMany(models.StyleFit, {
            through: models.MeasureStyleFitInfo, // linking table
            foreignKey: 'measure_guide_id',
            otherKey: 'style_fit_id',
            as: 'style_fits', // alias for eager loading
        });
        MeasureGuide.hasOne(models.MeasureGuideI18n, {
          foreignKey: 'measure_guide_id',
          as: 'MeasureGuideI18ns',  // this is the actual alias
        });

    }
  }

  MeasureGuide.init(
    {
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      value: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },

      status: {
        type: DataTypes.ENUM('active', 'inactive'),
        allowNull: false,
        defaultValue: 'inactive',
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
      tableName: 'measure_guides',
      modelName: 'MeasureGuide',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      deletedAt: 'deleted_at',
    }
  );

  return MeasureGuide;
};
