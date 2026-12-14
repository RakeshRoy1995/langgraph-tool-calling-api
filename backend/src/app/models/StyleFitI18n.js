'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class StyleFitI18n extends Model {
        static associate({ Language, StyleFit }) {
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

            // Foreign key to style_fits.id
            this.belongsTo(StyleFit, {
                foreignKey: 'style_fit_id',
                as: 'style_fit_details',
            });
        }
    }
    StyleFitI18n.init({
        language_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        language_code: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        style_fit_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        title: DataTypes.STRING,
        description: DataTypes.TEXT,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true,
        createdAt: false,
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        tableName: 'style_fit_i18n',
        modelName: 'StyleFitI18n',
        timestamps: true
    });
    return StyleFitI18n;
};