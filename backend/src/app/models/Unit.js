'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Unit extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({}) {
            // define association here
        }
    }
    Unit.init({
        title: DataTypes.STRING,
        unit_type: DataTypes.INTEGER,
        unit_code: DataTypes.STRING,
        description: DataTypes.TEXT,
        status: DataTypes.STRING,
        icon: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
        language: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true,
        tableName: 'units',
        modelName: 'Unit',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });
    return Unit;
};