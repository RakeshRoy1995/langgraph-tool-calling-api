'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class WebsiteContent extends Model {
        static associate(models) {
            WebsiteContent.hasMany(models.WebsiteContentI18n, {
                foreignKey: 'website_content_id',
                as: 'i18n'
            });
        }
    }

    WebsiteContent.init({
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        content_key: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        content_value: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false
        },
        created_by: {
            type: DataTypes.JSON,
            allowNull: true
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false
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
    }, {
        sequelize,
        paranoid: true,
        tableName: 'website_contents',
        modelName: 'WebsiteContent',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });

    return WebsiteContent;
};