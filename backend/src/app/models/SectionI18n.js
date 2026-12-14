'use strict';
const {
    Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class SectionI18n extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate() {
        // define association here
        }
    }
    SectionI18n.init({
        section_id: DataTypes.INTEGER,
        language_id: DataTypes.INTEGER,
        language_code: DataTypes.STRING,
        title: DataTypes.STRING,
        link: DataTypes.STRING,
        created_at: DataTypes.DATE,
        created_by: DataTypes.JSONB,
        updated_at: DataTypes.DATE,
        updated_by: DataTypes.JSONB,
        deleted_at: DataTypes.DATE,
    }, {
        sequelize,
        modelName: 'SectionI18n',
        tableName: 'section_i18n',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at',
    });
    return SectionI18n;
};