'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class BrandI18n extends Model {
    static associate({ Language, Brand }) {
      // Foreign key to languages.id
      this.belongsTo(Language, {
        foreignKey: 'language_id',
        as: 'language_details',
      });

      // Foreign key to languages.code
      this.belongsTo(Language, {
        foreignKey: 'language_code',
        targetKey: 'code',
        as: 'language_by_code',
      });

      // Foreign key to brands.id
      this.belongsTo(Brand, {
        foreignKey: 'brands_id',
      });
    }
  }

  BrandI18n.init(
    {
      language_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      language_code: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      brands_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      website_link: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      slug: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'BrandI18n',
      tableName: 'brand_i18n',
      underscored: true,
      timestamps: true,
      paranoid: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      deletedAt: 'deleted_at',
    }
  );

  return BrandI18n;
};
