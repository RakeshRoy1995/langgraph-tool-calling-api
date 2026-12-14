'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class AdditionalInfo extends Model {
        static associate(models) {
            // Optional attachment relation
            this.belongsTo(models.Attachment, { 
                foreignKey: 'attachment_id', 
                as: 'attachment' 
            });

            // Relation with translations
            this.hasOne(models.AdditionalInfoI18n, {
                foreignKey: 'additional_info_id',
                as: 'i18n'
            });

            // Relation with products
            // this.hasMany(models.ProductAdditionalInfo, {
            //     foreignKey: 'additional_info_id',
            //     as: 'product_additional_infos'
            // });

            this.belongsToMany(models.Product, {
                foreignKey: 'additional_info_id',
                through: 'product_additional_info',
                as: 'products',
                timestamps: false
            });
        }
    }

    AdditionalInfo.init({
        attachment_id: { type: DataTypes.INTEGER, allowNull: true },
        value: { type: DataTypes.STRING(255), allowNull: true },
    }, {
        sequelize,
        tableName: 'additional_info',
        modelName: 'AdditionalInfo',
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });

    return AdditionalInfo;
};
