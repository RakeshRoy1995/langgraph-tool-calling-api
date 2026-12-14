'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class AdminSettings extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        // static associate(models) {
        //     // define association here
        // }
    }
    AdminSettings.init({
        title: DataTypes.STRING,
        value: DataTypes.STRING,
        content_type: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
    }, {
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: false,
        deletedAt: 'deleted_at',
        tableName: 'admin_settings',
        modelName: 'AdminSettings',
        timestamps: true
    });
    return AdminSettings;
};