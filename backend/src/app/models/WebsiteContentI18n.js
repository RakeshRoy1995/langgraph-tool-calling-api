'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class WebsiteContentI18n extends Model {
        static associate(models) {
            WebsiteContentI18n.belongsTo(models.WebsiteContent, {
                foreignKey: 'website_content_id',
                as: 'website_content',
                onDelete: 'CASCADE'
            });
        }
    }

    WebsiteContentI18n.init({
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        website_content_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        language_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        language_code: {
            type: DataTypes.STRING,
            allowNull: true
        },
        content_value: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false
        },
        deleted_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        created_by: {
            type: DataTypes.JSON,
            allowNull: true
        },
        updated_by: {
            type: DataTypes.JSON,
            allowNull: true
        },
        deleted_by: {
            type: DataTypes.JSON,
            allowNull: true
        }
    }, {
        sequelize,
        paranoid: true,
        tableName: 'website_content_i18n',
        modelName: 'WebsiteContentI18n',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });

    return WebsiteContentI18n;
};