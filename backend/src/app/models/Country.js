'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Country extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Website, CountryI18n }) {
            this.belongsToMany(Website, { foreignKey: 'country_id', otherKey: 'website_id', through: 'website_country_settings', as: 'websites' });
            this.hasMany(CountryI18n, { foreignKey: 'countries_id', as: 'country_i18n' });
        }
    }

    Country.init({
        name: DataTypes.STRING,
        phone_code: DataTypes.STRING,
        code: DataTypes.STRING,
        flag: DataTypes.STRING,
        currency_id: DataTypes.INTEGER,
        is_active: DataTypes.BOOLEAN,
        created_by: DataTypes.JSON,
        updated_by: DataTypes.JSON,
        deleted_by: DataTypes.JSON,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE,
    }, {
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        tableName: 'countries',
        modelName: 'Country',
        timestamps: true
    });
    return Country;
};