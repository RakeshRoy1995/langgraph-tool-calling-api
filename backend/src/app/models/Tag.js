'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Tag extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Product , TagI18n}) {
            this.belongsToMany(Product, { foreignKey: 'tag_id', through: 'product_tags', as: 'products' });
            this.hasOne(TagI18n, { foreignKey: 'tag_id', as: 'tag_i18n' });
            // define association here
        }
    }
    Tag.init(
        {
            title: DataTypes.STRING,
            description: DataTypes.TEXT,
            status: DataTypes.STRING,
            sequence: DataTypes.INTEGER,
            type: {
                type: DataTypes.ENUM('color', 'product', 'category'),
                allowNull: false,
            },
            is_filter: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            language: DataTypes.STRING,
            styles: DataTypes.JSON,
            created_at: DataTypes.DATE,
            updated_at: DataTypes.DATE,
            deleted_at: DataTypes.DATE
        },
        {
            sequelize,
            paranoid: true,
            tableName: 'tags',
            modelName: 'Tag',
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
        }
    );
    return Tag;
};
