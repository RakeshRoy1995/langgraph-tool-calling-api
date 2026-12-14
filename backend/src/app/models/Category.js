'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Category extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Attachment, Category, Product, ProductCategorySequence, SizeGuide, Website, CategoryI18n, Section, LayoutConfig, Tag, ProductBreadcrumbCategories }) {
            // define association here
            this.belongsTo(Attachment, { foreignKey: 'attachment_id', as: 'attachment' });
            this.belongsTo(Attachment, { foreignKey: 'icon_id', as: 'icon' });
            //this.hasMany(Category, { foreignKey: 'parent_id', as: 'categories' });
            this.belongsTo(Category, { foreignKey: 'parent_id', as: 'category' });
            this.belongsTo(Website, { foreignKey: 'website_id', as: 'website' });
            // for showing category as `menus_items`

            this.belongsTo(Category, {
                foreignKey: 'parent_id',
                as: 'parent'
            });

            // rename:
            // this.belongsToMany(Product, { foreignKey: 'category_id', through: 'product_categories', as: 'productsCategory' });
            // this.hasMany(Category, { foreignKey: 'parent_id', as: 'categories' });
            // this.hasMany(ProductCategory, { foreignKey: 'category_id', as: 'categories_product' });
            this.belongsToMany(Product, { foreignKey: 'category_id', through: 'product_category_sequences', as: 'productsCategory' });
            this.hasMany(Category, { foreignKey: 'parent_id', as: 'categories' });
            this.hasMany(ProductCategorySequence, { foreignKey: 'category_id', as: 'categories_product' });
            this.belongsTo(SizeGuide, { foreignKey: 'size_guide_id', as: 'prod_size_guide' });
            this.hasOne(CategoryI18n, { foreignKey: 'category_id', as: 'category_i18n' });
            this.hasOne(CategoryI18n, { foreignKey: 'category_id', as: 'i18n' });
            this.belongsToMany(Section, {
                through: 'category_sections',
                foreignKey: 'category_id',
                otherKey: 'section_id',
                as: 'sections',
                timestamps: false
            });
            this.belongsToMany(LayoutConfig, {
                through: 'layout_config_category',
                foreignKey: 'category_id',
                otherKey: 'layout_config_id',
                as: 'layout_configs',
                timestamps: false
            });
            this.belongsToMany(Tag, {
                foreignKey: 'category_id',
                through: 'category_tags',
                as: 'tags',
                // timestamps: false
            });
            this.hasMany(ProductBreadcrumbCategories, {
                foreignKey: 'category_id',
                as: 'product_breadcrumb_categories'
            });
        }
    }
    Category.init(
        {
            title: DataTypes.STRING,
            category_page_title: DataTypes.TEXT,
            description: DataTypes.TEXT,
            status: DataTypes.STRING,
            is_inventory: DataTypes.BOOLEAN,
            show_shop_by_category: DataTypes.BOOLEAN,
            is_sale: DataTypes.BOOLEAN,
            sequence: DataTypes.INTEGER,
            color: DataTypes.STRING,
            items_count: DataTypes.INTEGER,
            slug: DataTypes.STRING,
            language: DataTypes.STRING,
            meta_title: DataTypes.STRING,
            meta_tags: DataTypes.STRING,
            meta_description: DataTypes.TEXT,
            parent_id: DataTypes.INTEGER,
            attachment_id: DataTypes.INTEGER,
            icon_id: DataTypes.INTEGER,
            size_guide: DataTypes.STRING,
            size_guide_id: DataTypes.INTEGER,
            website_id: DataTypes.INTEGER,
            created_at: DataTypes.DATE,
            updated_at: DataTypes.DATE,
            deleted_at: DataTypes.DATE
        },
        {
            sequelize,
            paranoid: true,
            tableName: 'categories',
            modelName: 'Category',
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
        }
    );
    return Category;
};
