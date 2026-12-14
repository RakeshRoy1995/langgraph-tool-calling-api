'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductCategorySequence extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Product, Category }) {
            // define association here
            this.belongsTo(Product, { foreignKey: 'product_id', as: 'products' });
            this.belongsTo(Category, { foreignKey: 'category_id', as: 'categories' });
        }
    }
    ProductCategorySequence.init({
        product_id: DataTypes.INTEGER,
        category_id: DataTypes.INTEGER,
        sequence: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: false,
        deletedAt: 'deleted_at',
        modelName: 'ProductCategorySequence',
        tableName: 'product_category_sequences',
        timestamps: true
    });
    return ProductCategorySequence;
};