'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class LayoutConfig extends Model {
        static associate({ LayoutBlock, Product, Category }) {
            this.belongsToMany(LayoutBlock, { foreignKey: 'layout_config_id', otherKey: 'layout_block_id', through: 'layout_config_blocks', as: 'blocks', timestamps: false });
            this.belongsToMany(Product, { foreignKey: 'layout_config_id', otherKey: 'product_id', through: 'layout_config_product', as: 'products', timestamps: false });
            this.belongsToMany(Category, { foreignKey: 'layout_config_id', otherKey: 'category_id', through: 'layout_config_category', as: 'categories', timestamps: false });
        }
    }

    LayoutConfig.init(
        {
            id: {
                type: DataTypes.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            title: {
                type: DataTypes.STRING(255),
                allowNull: false
            },
            slug: {
                type: DataTypes.STRING,
                unique: true
            },
            row: {
                type: DataTypes.INTEGER,
                allowNull: false
            },
            column_start: {
                type: DataTypes.INTEGER,
                allowNull: false
            },
            column_end: {
                type: DataTypes.INTEGER,
                allowNull: false
            },
            type: {
                type: DataTypes.ENUM('slide', 'book', 'single'),
                allowNull: false,
                defaultValue: 'single'
            },
            layout_mode: {
                type: DataTypes.ENUM('contained', 'fluid', 'fullWidth'),
                allowNull: false,
                defaultValue: 'contained'
            },
            is_active: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false
            },
            sequence: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            options: {
                type: DataTypes.JSON,
                allowNull: true
            },
            created_at: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: DataTypes.NOW
            },
            created_by: {
                type: DataTypes.JSON,
                allowNull: true
            },
            updated_at: {
                type: DataTypes.DATE,
                allowNull: true
            },
            updated_by: {
                type: DataTypes.JSON,
                allowNull: true
            },
            deleted_at: {
                type: DataTypes.DATE,
                allowNull: true
            },
            deleted_by: {
                type: DataTypes.JSON,
                allowNull: true
            }
        },
        {
            sequelize,
            modelName: 'LayoutConfig',
            tableName: 'layout_configs',
            paranoid: true, // enables soft deletes
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
            timestamps: true
        }
    );

    return LayoutConfig;
};
