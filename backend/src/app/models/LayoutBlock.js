'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class LayoutBlock extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
        static associate({ LayoutConfig, LayoutBlockI18n}) {
            this.hasOne(LayoutBlockI18n, {
                foreignKey: 'layout_block_id',
                as: 'block_i18n'
            });
            this.belongsToMany(LayoutConfig, { foreignKey: 'layout_block_id', otherKey: 'layout_config_id', through: 'layout_config_blocks', as: 'layout_configs', timestamps: false });
        }
    }

    LayoutBlock.init({
        id: {
            allowNull: false,
            autoIncrement: true,
            primaryKey: true,
            type: DataTypes.INTEGER
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        contents: {
            type: DataTypes.JSONB,
            allowNull: false,
            defaultValue: {}
        },
        options: {
            type: DataTypes.JSONB,
            allowNull: false,
            defaultValue: {}
        },
        styles: {
            type: DataTypes.JSONB,
            allowNull: true,
            defaultValue: {}
        },
        link: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        version: {
            type: DataTypes.STRING,
            allowNull: false
        },
        status: {
            type: DataTypes.ENUM('draft', 'published', 'archived'),
            allowNull: false,
            defaultValue: 'draft'
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        sequence: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        created_by: {
            type: DataTypes.JSONB,
            allowNull: true
        },
        updated_by: {
            type: DataTypes.JSONB,
            allowNull: true
        },
        deleted_by: {
            type: DataTypes.JSONB,
            allowNull: true,
            defaultValue: null
        },
        created_at: {
            allowNull: false,
            defaultValue: DataTypes.NOW,
            type: DataTypes.DATE
        },
        updated_at: {
            allowNull: true,
            defaultValue: DataTypes.NOW,
            type: DataTypes.DATE
        },
        deleted_at: {
            allowNull: true,
            type: DataTypes.DATE
        }
    }, {
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        tableName: 'layout_blocks',
        modelName: 'LayoutBlock',
        timestamps: true,
    });

    return LayoutBlock;
};