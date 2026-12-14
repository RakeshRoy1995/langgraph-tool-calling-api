'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class StyleFitAttachment extends Model {
    // associations can be added later
  }

  StyleFitAttachment.init(
    {
      style_fit_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true, // composite PK
      },

      attachment_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true, // composite PK
      },
    },
    {
      sequelize,
      tableName: 'style_fit_attachments',
      modelName: 'StyleFitAttachment',
      timestamps: false,   // no created_at / updated_at
      paranoid: false,     // no soft delete
    }
  );

  return StyleFitAttachment;
};
