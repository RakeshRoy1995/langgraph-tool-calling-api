'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductSpecifications extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Product, Specification, ProductSpecI18n }) {
            // define association here
            this.belongsTo(Product, { foreignKey: 'product_id', as: 'products' });
            this.belongsTo(Specification, { foreignKey: 'specification_id', as: 'specifications' });
            this.hasOne(ProductSpecI18n, { foreignKey: 'product_spec_id', as: 'prod_spec_i18n' });
        }
    }
    ProductSpecifications.init({
        product_id: DataTypes.INTEGER,
        specification_id: DataTypes.INTEGER,
        details: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: false,
        deletedAt: 'deleted_at',
        modelName: 'ProductSpecifications',
        tableName: 'product_specifications',
        timestamps: true
    });
    return ProductSpecifications;
};