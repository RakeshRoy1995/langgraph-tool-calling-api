'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class MenuItem extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ Attachment }) {
            this.belongsTo(Attachment, { foreignKey: 'attachment_id', as: 'attachment' })
            this.hasMany(MenuItem, { foreignKey: 'parent_id', as: 'menu_items' })
            this.belongsTo(MenuItem, { foreignKey: 'parent_id', as: 'parent' })
        }
    }
    MenuItem.init({
        menu_id: DataTypes.INTEGER,
        attachment_id: DataTypes.INTEGER,
        title: DataTypes.STRING,
        styles: DataTypes.STRING,
        link: DataTypes.STRING,
        parent_id: DataTypes.INTEGER,
        type: DataTypes.STRING,
        type_id: DataTypes.INTEGER,
        sequence: DataTypes.INTEGER,
        status: DataTypes.STRING,
        show_child: DataTypes.BOOLEAN,
        created_at: DataTypes.DATE,
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        defaultScope: {
            attributes: {
                exclude: ['created_at', 'updated_at', 'deleted_at', 'AttachmentId']
            }
        },
        scopes: {
            defaultScope: {},
            exclude: {
                attributes: {
                    exclude: ['created_at', 'updated_at', 'deleted_at', 'AttachmentId']
                },
            },
        },
        sequelize,
        paranoid: true, // for soft-delete
        createdAt: false,
        updatedAt: false,
        deletedAt: 'deleted_at',
        tableName: 'menu_items',
        modelName: 'MenuItem',
        timestamps: true
    });
    return MenuItem;
};