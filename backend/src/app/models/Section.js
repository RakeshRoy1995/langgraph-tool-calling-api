'use strict';
const {
    Model
} = require('sequelize');
const { SectionConstant } = require('../v2/constant');

module.exports = (sequelize, DataTypes) => {
    class Section extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Category,SectionItem }) {
        // define association here
            this.belongsToMany(Category, {
                through: 'category_sections',
                foreignKey: 'section_id',
                otherKey: 'category_id',
                as: 'categories',
                timestamps: false
            });
            this.hasMany(SectionItem, {
                foreignKey: 'section_id',
                as: 'section_items'
            })
        }
    }
    Section.init({
        website_id: DataTypes.INTEGER,
        title: DataTypes.STRING,
        link: DataTypes.STRING,
        row: DataTypes.INTEGER,
        column_start: DataTypes.INTEGER,
        column_end: DataTypes.INTEGER,
        type: DataTypes.ENUM(SectionConstant.SECTION_TYPE_CAROUSEL, SectionConstant.SECTION_TYPE_MULTIPLE, SectionConstant.SECTION_TYPE_SINGLE),
        item_type: DataTypes.ENUM(SectionConstant.SECTION_ITEM_TYPE_PRODUCT, SectionConstant.SECTION_ITEM_TYPE_CATEGORY, SectionConstant.SECTION_ITEM_TYPE_CUSTOM),
        limit: DataTypes.INTEGER,
        is_active: DataTypes.BOOLEAN,
        sequence: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        created_by: DataTypes.JSONB,
        updated_at: DataTypes.DATE,
        updated_by: DataTypes.JSONB,
        deleted_at: DataTypes.DATE,
    }, {
        sequelize,
        modelName: 'Section',
        tableName: 'sections',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });
    return Section;
};