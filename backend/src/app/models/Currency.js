'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Currency extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Website, VatConfig }) {
            // define association here
            this.hasOne(Website, { foreignKey: 'currency_id', as: 'website' });
            this.hasOne(VatConfig, { foreignKey: 'currency_id', as: 'vat_config' });
        }
    }
    Currency.init(
        {
            title: DataTypes.STRING,
            symbol: DataTypes.STRING,
            code: DataTypes.STRING,
            exchange_rate: DataTypes.DOUBLE,
            extra_rate: DataTypes.DOUBLE,
            status: DataTypes.STRING,
            sequence: DataTypes.INTEGER,
            created_at: DataTypes.DATE,
            updated_at: DataTypes.DATE
        },
        {
            sequelize,
            paranoid: true, // for soft-delete
            createdAt: false,
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
            tableName: 'currencies',
            modelName: 'Currency',
            timestamps: true
        }
    );
    return Currency;
};
