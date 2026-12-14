'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class CategoryTag extends Model {
    static associate({ Category, Tag }) {
      this.belongsTo(Category, {
        foreignKey: 'category_id',
        as: 'category',
      });

      this.belongsTo(Tag, {
        foreignKey: 'tag_id',
        as: 'tag',
      });
    }
  }

  CategoryTag.init(
    {
      id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      tag_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'tags',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      category_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'categories',
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      tableName: 'category_tags',
      modelName: 'CategoryTag',
      paranoid: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      deletedAt: 'deleted_at',
    }
  );

  return CategoryTag;
};