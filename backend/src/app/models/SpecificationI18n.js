"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
    class SpecificationI18n extends Model {
        static associate({ Language, Specification }) {
            // FK: languages_id → languages.id
            this.belongsTo(Language, {
                foreignKey: "language_id",
                as: "language_details",
            });

            // FK: languages_code → languages.code
            this.belongsTo(Language, {
                foreignKey: "language_code",
                targetKey: "code",
                as: "language_by_code",
            });

            // FK: specifications_id → specifications.id
            this.belongsTo(Specification, {
                foreignKey: "specifications_id",
                // as: 'specification_details',
            });
        }
    }

    SpecificationI18n.init(
        {
            language_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            language_code: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            specifications_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
            },
            title: {
                type: DataTypes.STRING,
                allowNull: true,
            },
        },
        {
            sequelize,
            modelName: "SpecificationI18n",
            tableName: "specification_i18n",
            underscored: true,
            paranoid: true,
            timestamps: true,
            createdAt: "created_at",
            updatedAt: "updated_at",
            deletedAt: "deleted_at",
        }
    );

    return SpecificationI18n;
};
