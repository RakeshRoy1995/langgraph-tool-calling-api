'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Vendor extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate() {
            // define association here
        }
    }
    Vendor.init(
        {
            title: DataTypes.STRING,
            comment: DataTypes.TEXT,
            street: DataTypes.STRING,
            city: DataTypes.STRING,
            display_name: DataTypes.STRING,
            zip: DataTypes.STRING,
            ref: DataTypes.STRING,
            email: DataTypes.STRING,
            website: DataTypes.STRING,
            street2: DataTypes.STRING,
            barcode: DataTypes.STRING,
            active: DataTypes.BOOLEAN,
            phone: DataTypes.STRING,
            type: DataTypes.STRING,
            birthdate: DataTypes.DATEONLY,
            vat: DataTypes.STRING,
            gender: DataTypes.STRING,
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
            tableName: 'vendors',
            modelName: 'Vendor',
            timestamps: true
        }
    );
    return Vendor;
};