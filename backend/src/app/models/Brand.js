'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Brand extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Attachment, BrandI18n }) {
            // define association here
            // many to many relationship with website
            // this.belongsToMany(Website, { foreignKey: 'brand_id', through: 'brand_website', as: 'websites' })
            this.belongsTo(Attachment, { foreignKey: 'attachment_id', as: 'attachment' });
            this.hasMany(BrandI18n, { foreignKey: 'brands_id', as: 'barnd_i18n' });
        }
    }
    Brand.init({
        title: DataTypes.STRING,
        description: DataTypes.TEXT,
        sequence: DataTypes.INTEGER,
        website_link: DataTypes.STRING,
        slug: DataTypes.STRING,
        attachment_id: DataTypes.INTEGER,
        status: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true,
        tableName: 'brands',
        modelName: 'Brand',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });

    return Brand;
};