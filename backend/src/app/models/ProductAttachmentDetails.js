'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductAttachmentDetails extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Attachment, Product, Attribute, AttributeValue, ProductAttachmentDetailsAttachment }) {
            // define association here
            this.belongsTo(Product, { foreignKey: 'product_id', as: 'products' });
            this.belongsTo(Attribute, { foreignKey: 'attribute_id', as: 'attributes' });
            this.belongsTo(AttributeValue, { foreignKey: 'attribute_value_id', as: 'attributeValues' });
            this.belongsToMany(Attachment, { foreignKey: 'product_attachment_details_id', through: 'product_attachment_details_attachments', as: 'attachments' });
            this.hasMany(ProductAttachmentDetailsAttachment, { foreignKey: 'product_attachment_details_id', as: 'prod_attach' });
        }
    }
    ProductAttachmentDetails.init({
        product_id: DataTypes.INTEGER,
        attribute_id: DataTypes.INTEGER,
        attribute_value_id: DataTypes.INTEGER,
        attachment_ids: DataTypes.STRING,
        sequence: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: false,
        deletedAt: 'deleted_at',
        tableName: 'product_attachment_details',
        modelName: 'ProductAttachmentDetails',
        timestamps: true
    });
    return ProductAttachmentDetails;
};