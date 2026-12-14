'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Attachment extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Brand, ProductPackage, ProductAttachmentDetails, ProductAttachmentDetailsAttachment , StyleFit , StyleFitAttachment, AttachmentResize}) {

            // define association here
            this.hasOne(Brand);
            this.belongsToMany(ProductPackage, { foreignKey: 'attachment_id', through: 'product_package_attachment', as: 'attachments' });
            this.belongsToMany(ProductAttachmentDetails, { foreignKey: 'attachment_id', through: 'product_attachment_details_attachments', as: 'p_a_details' });
            this.hasMany(ProductAttachmentDetailsAttachment, { foreignKey: 'attachment_id', as: 'product_attachment_details_attachmentss' });
            this.belongsToMany(StyleFit, {
                through: StyleFitAttachment,
                foreignKey: 'attachment_id',
                otherKey: 'style_fit_id',
                as: 'style_fits',
            });
            this.hasMany(AttachmentResize, { foreignKey: 'attachment_id', as: 'resizes' });
            this.hasOne(AttachmentResize, { foreignKey: 'attachment_id', as: 'resize' });
        }
    }

    Attachment.init({
        original_name: DataTypes.STRING,
        mime_type: DataTypes.STRING,
        path: DataTypes.STRING,
        directory: DataTypes.STRING,
        size: DataTypes.FLOAT,
        type: DataTypes.STRING,
        width: DataTypes.INTEGER,
        height: DataTypes.INTEGER,
        ratio: DataTypes.FLOAT,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true,
        tableName: 'attachments',
        modelName: 'Attachment',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });
    return Attachment;
};
