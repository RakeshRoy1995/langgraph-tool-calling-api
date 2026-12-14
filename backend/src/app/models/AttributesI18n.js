'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class AttributeI18n extends Model {
        static associate({ Language, Attribute }) {
            // Associate with languages table via ID
            this.belongsTo(Language, {
                foreignKey: 'language_id',
                as: 'language_details'
            });

            // Associate with languages table via code
            this.belongsTo(Language, {
                foreignKey: 'language_code',
                targetKey: 'code',
                as: 'language_by_code'
            });

            // Associate with attributes table
            this.belongsTo(Attribute, {
                foreignKey: 'attributes_id',
                as: 'attribute'
            });
        }
    }

    AttributeI18n.init({
        language_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        language_code: {
            type: DataTypes.STRING,
            allowNull: false
        },
        attributes_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        title: {
            type: DataTypes.STRING,
            allowNull: false
        }
    }, {
        sequelize,
        modelName: 'AttributeI18n',
        tableName: 'attribute_i18n',
        underscored: true,
        paranoid: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });

    return AttributeI18n;
};
