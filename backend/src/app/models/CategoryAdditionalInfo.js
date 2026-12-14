'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class CategoryAdditionalInfo extends Model {
        /**
         * Helper method for defining associations.
         */
        static associate({ Category, AdditionalInfo }) {
            this.belongsTo(Category, {
                foreignKey: 'category_id',
                as: 'category'
            });

            this.belongsTo(AdditionalInfo, {
                foreignKey: 'additional_info_id',
                as: 'additional_info'
            });
        }
    }

    CategoryAdditionalInfo.init({
        category_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        additional_info_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        }
    }, {
        sequelize,
        tableName: 'category_additional_info',
        modelName: 'CategoryAdditionalInfo',
        timestamps: false // no created_at / updated_at in migration
    });

    return CategoryAdditionalInfo;
};