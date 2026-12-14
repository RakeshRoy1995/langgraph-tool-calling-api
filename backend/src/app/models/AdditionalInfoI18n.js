'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class AdditionalInfoI18n extends Model {
        static associate(models) {
            this.belongsTo(models.AdditionalInfo, {
                foreignKey: 'additional_info_id',
                as: 'additional_info'
            });

            this.belongsTo(models.Language, {
                foreignKey: 'language_id',
                as: 'language'
            });
        }
    }

    AdditionalInfoI18n.init({
        additional_info_id: { type: DataTypes.INTEGER, allowNull: false },
        value: { type: DataTypes.STRING(255), allowNull: true },
        language_id: { type: DataTypes.INTEGER, allowNull: false },
        language_code: { type: DataTypes.STRING, allowNull: false, defaultValue: 'en' },
    }, {
        sequelize,
        tableName: 'additional_info_i18n',
        modelName: 'AdditionalInfoI18n',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });

    return AdditionalInfoI18n;
};
