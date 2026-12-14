'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class CategoryI18n extends Model {
    static associate({ Language, Category }) {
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

      // Foreign key to categories.id
      this.belongsTo(Category, {
        foreignKey: 'category_id',
        targetKey: 'id',
        as: 'category_details',
      });
    }
  }

  CategoryI18n.init(
    {
      language_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      language_code: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      category_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      category_page_title: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      slug: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      meta_title: {
        type: DataTypes.STRING,
      },
      meta_tags: {
        type: DataTypes.STRING
      },
      meta_description: {
        type: DataTypes.TEXT,
      },
      created_at: DataTypes.DATE,
      updated_at: DataTypes.DATE,
      deleted_at: DataTypes.DATE,
    },
    {
      sequelize,
      modelName: 'CategoryI18n',
      tableName: 'category_i18n',
      underscored: true,
      timestamps: true,
      paranoid: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      deletedAt: 'deleted_at',
    }
  );

  return CategoryI18n;
};