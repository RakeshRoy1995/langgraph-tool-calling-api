'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class CountryI18n extends Model {
        static associate({ Language, Country }) {
            this.belongsTo(Language, {
                foreignKey: 'language_id',
                as: 'language_details',
            });

            this.belongsTo(Language, {
                foreignKey: 'language_code',
                targetKey: 'code',
                as: 'language_by_code',
            });

            this.belongsTo(Country, {
                foreignKey: 'countries_id',
                as: 'country_details',
            });
        }
    }

    CountryI18n.init(
        {
            language_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            language_code: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            countries_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            name: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            code: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
        },
        {
            sequelize,
            modelName: 'CountryI18n',
            tableName: 'country_i18n',
            underscored: true,
            paranoid: true,
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
        }
    );

    return CountryI18n;
};
