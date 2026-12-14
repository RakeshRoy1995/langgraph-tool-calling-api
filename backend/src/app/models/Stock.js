'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Stock extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Product, ProductVariant, Warehouse, Location }) {
            // define association here
            this.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
            this.belongsTo(ProductVariant, { foreignKey: 'product_variant_id', as: 'product_variant' });
            this.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });
            this.belongsTo(Location, { foreignKey: 'location_id', as: 'location' });
        }
    }
    Stock.init({
        product_id: DataTypes.INTEGER,
        product_variant_id: DataTypes.INTEGER,
        lot_id: DataTypes.INTEGER,
        onhand_quantity: DataTypes.INTEGER,
        reserved_quantity: DataTypes.INTEGER,
        forecasted_quantity: DataTypes.INTEGER,
        available_quantity: DataTypes.INTEGER,
        warehouse_id: DataTypes.INTEGER,
        location_id: DataTypes.INTEGER,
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
        paranoid: true,
        tableName: 'stocks',
        modelName: 'Stock',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });

    return Stock;
};