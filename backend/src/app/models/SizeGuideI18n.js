'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class SizeGuideI18n extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Language, SizeGuide }) {
            // define association here
            this.belongsTo(SizeGuide, {
                foreignKey: 'size_guide_id',
                as: 'size_guide',
            });
            this.belongsTo(Language, {
                foreignKey: 'language_id',
                as: 'language_details',
            });

            // Foreign key to languages.code
            this.belongsTo(Language, {
                foreignKey: 'language_code',
                targetKey: 'code',
                as: 'language_by_code',
            });

        }
    }
    SizeGuideI18n.init({
        id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            primaryKey: true,
            autoIncrement: true
        },
        language_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        language_code: {
            type: DataTypes.STRING,
            allowNull: false
        },
        size_guide_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        title: DataTypes.STRING,
        value: DataTypes.STRING,
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: sequelize.fn('now')
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: sequelize.fn('now')
        },
        deleted_at: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        sequelize,
        tableName: 'size_guide_i18n',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
        paranoid: true,
        underscored: true
    });

    return SizeGuideI18n;
};
