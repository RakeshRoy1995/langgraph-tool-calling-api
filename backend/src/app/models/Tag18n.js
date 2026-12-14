'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class TagI18n extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate() {
            // define association here
        }
    }
    TagI18n.init(
        {
            language_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            language_code: {
                type: DataTypes.STRING,
                allowNull: false,
            },
        
            title: DataTypes.STRING,
            description: DataTypes.TEXT,
            status: DataTypes.STRING,
            created_at: DataTypes.DATE,
            updated_at: DataTypes.DATE,
            deleted_at: DataTypes.DATE
        },
        {
            sequelize,
            paranoid: true,
            tableName: 'tag_i18n',
            modelName: 'TagI18n',
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
        }
    );
    return TagI18n;
};
