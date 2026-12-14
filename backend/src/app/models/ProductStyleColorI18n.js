'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductStyleColorI18n extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ ProductStyleColors }) {
            this.belongsTo(ProductStyleColors, { foreignKey: 'product_sc_id' });
            // define association here
        }
    }
    ProductStyleColorI18n.init({
        language_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        language_code: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        product_sc_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        title: DataTypes.STRING,
        description: DataTypes.TEXT,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true,
        tableName: 'product_sc_i18n',
        modelName: 'ProductStyleColorI18n',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });
    return ProductStyleColorI18n;
};