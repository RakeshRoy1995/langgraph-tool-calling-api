'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductAttachmentDetailsAttachment extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ ProductAttachmentDetails, Attachment }) {
            // define association here
            this.belongsTo(ProductAttachmentDetails, { foreignKey: 'product_attachment_details_id', as: 'product_attach' });
            this.belongsTo(Attachment, { foreignKey: 'attachment_id', as: 'attachment' });
        }
    }
    ProductAttachmentDetailsAttachment.init({
        attachment_id: DataTypes.INTEGER,
        product_attachment_details_id: DataTypes.INTEGER,
        sequence: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: false,
        deletedAt: 'deleted_at',
        modelName: 'ProductAttachmentDetailsAttachment',
        tableName: 'product_attachment_details_attachments',
        timestamps: true
    });
    return ProductAttachmentDetailsAttachment;
};