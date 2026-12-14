'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductStyleColors extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
        static associate({ProductStyleColorI18n}) {
            // define association here
            this.hasOne(ProductStyleColorI18n, { foreignKey: 'product_sc_id', as: 'psc_i18n' });
        }
    }
    ProductStyleColors.init({
        title: DataTypes.STRING,
        description: DataTypes.TEXT,
        sequence: DataTypes.INTEGER,
        status: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true,
        tableName: 'product_style_colors',
        modelName: 'ProductStyleColors',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });
    return ProductStyleColors;
};