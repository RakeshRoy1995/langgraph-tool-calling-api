'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Warehouse extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Location, Stock, Website }) {
            this.belongsTo(Location, { foreignKey: 'default_location_id', as: 'default_location' });
            this.belongsTo(Location, { foreignKey: 'return_location_id', as: 'return_location' });
            this.belongsTo(Location, { foreignKey: 'scrap_location_id', as: 'scrap_location' });
            this.belongsTo(Location, { foreignKey: 'sale_location_id', as: 'sale_location' });
            this.hasMany(Location, { foreignKey: 'warehouse_id', as: 'locations' });
            this.hasMany(Stock, { foreignKey: 'warehouse_id', as: 'stocks' });
            this.belongsToMany(Website, { foreignKey: 'warehouse_id', through: 'website_warehouses', as: 'websites' });
        }
    }
    Warehouse.init({
        title                   : DataTypes.STRING,
        short_title             : DataTypes.STRING,
        slug                    : DataTypes.STRING,
        address                 : DataTypes.STRING,
        contact                 : DataTypes.STRING,
        business_hour_start     : DataTypes.STRING,
        business_hour_end       : DataTypes.STRING,
        map_location            : DataTypes.STRING,
        type                    : DataTypes.STRING,
        is_default              : DataTypes.BOOLEAN,
        sequence                : DataTypes.INTEGER,
        default_location_id     : DataTypes.INTEGER,
        return_location_id      : DataTypes.INTEGER,
        scrap_location_id       : DataTypes.INTEGER,
        sale_location_id        : DataTypes.INTEGER,
        transit_location_id     : DataTypes.INTEGER,
        in_operation_type_id    : DataTypes.INTEGER,
        out_operation_type_id   : DataTypes.INTEGER,
        internal_operation_type_id : DataTypes.INTEGER,
        pick_operation_type_id  : DataTypes.INTEGER,
        pack_operation_type_id  : DataTypes.INTEGER,
        status                  : DataTypes.STRING,
        created_at              : DataTypes.DATE,
        updated_at              : DataTypes.DATE,
        deleted_at              : DataTypes.DATE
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
        tableName: 'warehouses',
        modelName: 'Warehouse',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',

    });

    return Warehouse;
};