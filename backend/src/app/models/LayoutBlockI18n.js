'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class LayoutBlockI18n extends Model {
        static associate({ LayoutBlock, Language }) {
            // Link to main layout_blocks table
            this.belongsTo(LayoutBlock, {
                foreignKey: 'layout_block_id',
                as: 'layout_blocks'
            });

            this.belongsTo(Language, {
                foreignKey: 'language_id',
                as: 'language_details',
            });
        }
    }

    LayoutBlockI18n.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true
            },
            layout_block_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },
            language_id: {
                type: DataTypes.INTEGER,
                allowNull: false
            },
            language_code: {
                type: DataTypes.STRING,
                allowNull: false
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
            created_at: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: DataTypes.NOW
            },
            created_by: {
                type: DataTypes.JSONB,
                allowNull: true
            },
            updated_at: {
                type: DataTypes.DATE,
                allowNull: true
            },
            updated_by: {
                type: DataTypes.JSONB,
                allowNull: true
            },
            deleted_at: {
                type: DataTypes.DATE,
                allowNull: true
            },
            deleted_by: {
                type: DataTypes.JSONB,
                allowNull: true
            }
        },
        {
            sequelize,
            modelName: 'LayoutBlockI18n',
            tableName: 'layout_block_i18n',
            timestamps: false,
        }
    );

    return LayoutBlockI18n;
};
