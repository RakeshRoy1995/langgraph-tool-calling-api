'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class AttributeValueI18n extends Model {
        static associate({ Language, AttributeValue }) {
            this.belongsTo(Language, {
                foreignKey: 'language_id',
                as: 'language_details',
            });

            this.belongsTo(Language, {
                foreignKey: 'language_code',
                targetKey: 'code',
                as: 'language_by_code',
            });

            this.belongsTo(AttributeValue, {
                foreignKey: 'attribute_values_id',
                as: 'attribute_value',
            });
        }
    }

    AttributeValueI18n.init(
        {
            language_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            language_code: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            attribute_values_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            value: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            color_code: {
                type: DataTypes.STRING,
                allowNull: true,
            },
        },
        {
            sequelize,
            modelName: 'AttributeValueI18n',
            tableName: 'attribute_value_i18n',
            underscored: true,
            paranoid: true,
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
        }
    );

    return AttributeValueI18n;
};
