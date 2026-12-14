'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Website extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Product, VatConfig, Country, PromotionSetting, PromotionSettingsWebsite, ProductBreadcrumbCategories }) {
            // define association here
            this.belongsToMany(Product, { foreignKey: 'website_id', through: 'website_products', as: 'products' });
            this.belongsToMany(Country, { foreignKey: 'website_id', otherKey: 'country_id', through: 'website_country_settings', as: 'countries', paranoid: true });
            this.belongsTo(VatConfig, { foreignKey: 'vat_id', as: 'vat' });
            this.belongsToMany(PromotionSetting, {
                through: PromotionSettingsWebsite,
                foreignKey: 'website_id',
                otherKey: 'promotion_setting_id',
                as: 'promotion_settings'
            });
            this.hasMany(ProductBreadcrumbCategories, { foreignKey: 'website_id', as: 'product_breadcrumb_categories' });
        }
    }
    Website.init({
        title: DataTypes.STRING,
        slug: DataTypes.STRING,
        url: DataTypes.STRING,
        status: DataTypes.STRING,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        currency_id: DataTypes.INTEGER,
        currency_code: DataTypes.STRING,
        vat_id: DataTypes.INTEGER,
        is_vat_applicable: DataTypes.BOOLEAN,
        vat_based_on: DataTypes.STRING,
        vat_config_type: DataTypes.STRING,
        language_code: DataTypes.STRING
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
        tableName: 'websites',
        modelName: 'Website',
        timestamps: true
    });
    return Website;
};