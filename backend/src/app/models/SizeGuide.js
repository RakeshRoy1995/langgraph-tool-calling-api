'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class SizeGuide extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({Category, StyleFit, SizeGuideI18n}) {
            // define association here
            this.hasMany(Category, { foreignKey: 'size_guide_id', as: 'categories' });
            this.hasMany(StyleFit, { foreignKey: 'size_guide_id', as: 'style_fits' });
            this.hasOne(SizeGuideI18n, { foreignKey: 'size_guide_id', as: 'i18n' });
            this.hasOne(SizeGuideI18n, { foreignKey: 'size_guide_id', as: 'size_guide_i18n' });
        }
    }
    SizeGuide.init({
        title: DataTypes.STRING,
        value: DataTypes.STRING,
        status: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true,
        tableName: 'size_guides',
        modelName: 'SizeGuide',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });

    return SizeGuide;
};