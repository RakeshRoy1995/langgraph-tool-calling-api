'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Location extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Warehouse, Location, Stock }) {
            this.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });
            this.hasMany(Location, { foreignKey: 'parent_id', as: 'locations' });
            this.belongsTo(Location, { foreignKey: 'parent_id', as: 'parent' });
            this.hasMany(Stock, { foreignKey: 'location_id', as: 'stocks' });
        }
    }

    Location.init({
        warehouse_id: DataTypes.INTEGER,
        location_type: DataTypes.STRING,
        parent_id: DataTypes.INTEGER,
        title: DataTypes.STRING,
        short_title: DataTypes.STRING,
        is_default: DataTypes.BOOLEAN,
        is_default_sale_location: DataTypes.BOOLEAN,
        is_scrap_location: DataTypes.BOOLEAN,
        is_return_location: DataTypes.BOOLEAN,
        removal_strategy: DataTypes.STRING,
        notes: DataTypes.TEXT,
        sequence: DataTypes.INTEGER,
        status: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        defaultScope: {
            attributes: {
                exclude: ['created_at', 'updated_at', 'deleted_at']
            }
        },
        scopes: {
            defaultScope: {},
            exclude: {
                attributes: {
                    exclude: ['created_at', 'updated_at', 'deleted_at']
                },
            },
        },
        sequelize,
        tableName: 'locations',
        modelName: 'Location',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });

    return Location;

};