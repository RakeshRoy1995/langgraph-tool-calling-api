'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class AdditionalCharge extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Product }) {
            // define association here
            this.belongsToMany(Product, { foreignKey: 'additional_charge_id', through: 'product_additional_charges', as: 'products' });
        }
    }
    AdditionalCharge.init(
        {
            title: DataTypes.STRING,
            status: DataTypes.STRING,
            charge_amount: DataTypes.DOUBLE,
            amount: DataTypes.DOUBLE,
            type: DataTypes.STRING,
            action: DataTypes.STRING,
            sequence: DataTypes.INTEGER,
            created_at: DataTypes.DATE,
            updated_at: DataTypes.DATE,
        },
        {
            sequelize,
            paranoid: true, // for soft-delete
            createdAt: false,
            updatedAt: false,
            deletedAt: 'deleted_at',
            tableName: 'additional_charges',
            modelName: 'AdditionalCharge',
            timestamps: true
        }
    );
    return AdditionalCharge;
};
