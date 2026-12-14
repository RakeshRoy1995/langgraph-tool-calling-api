'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class AttachmentResize extends Model {
        static associate({ Attachment }) {
            this.belongsTo(Attachment, { foreignKey: 'attachment_id', as: 'attachment' });
        }
    }

    AttachmentResize.init({
        attachment_id: DataTypes.INTEGER,
        label: DataTypes.STRING,
        width: DataTypes.INTEGER,
        height: DataTypes.INTEGER,
        ratio: DataTypes.FLOAT,
        mime_type: DataTypes.STRING,
        path: DataTypes.STRING,
        directory: DataTypes.STRING,
        size: DataTypes.FLOAT,
        fit: DataTypes.STRING,
        quality: DataTypes.INTEGER,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        sequelize,
        paranoid: true,
        tableName: 'attachment_resizes',
        modelName: 'AttachmentResize',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });
    return AttachmentResize;
};
