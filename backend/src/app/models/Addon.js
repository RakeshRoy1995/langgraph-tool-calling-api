'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Addon extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Attachment, Product }) {
            // define association here
            this.belongsTo(Attachment, { foreignKey: 'attachment_id', as: 'attachments' });
            this.belongsToMany(Product, { foreignKey: 'addon_id', through: 'product_addon', as: 'products' });
        }
    }
    Addon.init({
        title: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
        price: DataTypes.DOUBLE,
        attachment_id: DataTypes.INTEGER,
        description: DataTypes.TEXT,
        status: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE,
    }, {
        sequelize,
        paranoid: true,
        tableName: 'addons',
        modelName: 'Addon',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });
    return Addon;
};
