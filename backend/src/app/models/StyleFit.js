'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class StyleFit extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ SizeGuide, Product, StyleFitI18n, MeasureGuide, MeasureStyleFitInfo , Attachment , StyleFitAttachment  }) {
            // define association here
            this.belongsTo(SizeGuide, { foreignKey: 'size_guide_id', as: 'size_guide' });
            this.hasMany(Product, { foreignKey: 'style_fit_id', as: 'products' });
            this.hasOne(StyleFitI18n, { foreignKey: 'style_fit_id', as: 'i18n' });
            this.hasOne(StyleFitI18n, { foreignKey: 'style_fit_id', as: 'style_fit_i18n' });

            this.belongsToMany(MeasureGuide, {
                through: MeasureStyleFitInfo, // linking table
                foreignKey: 'style_fit_id',          // column in linking table pointing to this model
                otherKey: 'measure_guide_id',        // column pointing to the target model
                as: 'measure_guides',                // alias for eager loading
            });

                this.belongsToMany(Attachment, {
                through: StyleFitAttachment,
                foreignKey: 'style_fit_id',
                otherKey: 'attachment_id',
                as: 'attachments',
            });



        }
    }
    StyleFit.init(
        {
            title: DataTypes.STRING,
            value: DataTypes.STRING,
            description: DataTypes.TEXT,
            measurements: DataTypes.JSON,
            sequence: DataTypes.INTEGER,
            size_guide_id: DataTypes.INTEGER,
            status: DataTypes.STRING,
            created_at: DataTypes.DATE,
            updated_at: DataTypes.DATE,
            deleted_at: DataTypes.DATE
        },
        {
            sequelize,
            paranoid: true,
            tableName: 'style_fits',
            modelName: 'StyleFit',
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            deletedAt: 'deleted_at',
        }
    );
    return StyleFit;
};
