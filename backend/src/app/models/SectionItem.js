'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class SectionItem extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Category, Product }) {
            // define association here
            this.belongsTo(Category, {
                foreignKey: 'item_id',
                constraints: false,
                as: 'category'
            });

            this.belongsTo(Product, {
                foreignKey: 'item_id',
                constraints: false,
                as: 'product'
            })
        }
    }
    SectionItem.init({
        section_id: DataTypes.INTEGER,
        item_id: DataTypes.INTEGER,
        sequence: DataTypes.INTEGER,
        is_active: DataTypes.BOOLEAN,
        created_at: DataTypes.DATE,
        created_by: DataTypes.JSONB,
        updated_at: DataTypes.DATE,
        updated_by: DataTypes.JSONB,
        deleted_at: DataTypes.DATE,
    }, {
        sequelize,
        modelName: 'SectionItem',
        tableName: 'section_items',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });
    return SectionItem;
};