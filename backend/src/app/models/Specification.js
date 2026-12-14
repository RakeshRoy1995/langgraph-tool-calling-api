'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Specification extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ ProductSpecifications, SpecificationI18n }) {
            // define association here
            this.hasMany(ProductSpecifications, { foreignKey: 'specification_id', as: 'productSpecifications' });
            this.hasOne(SpecificationI18n, { foreignKey: 'specifications_id', as: 'spec_i18n' });
        }
    }
    Specification.init({
        title: DataTypes.STRING,
        status: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE
    }, {
        defaultScope: {
            attributes: {
                exclude: ['created_at', 'updated_at', 'deleted_at']
            }
        },
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: false,
        deletedAt: 'deleted_at',
        modelName: 'Specification',
        tableName: 'specifications',
        timestamps: true
    });
    return Specification;
};