'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class ProductPackage extends Model {
        /**
         * Helper method for defining associations.
         * This method is not a part of Sequelize lifecycle.
         * The `models/index` file will call this method automatically.
         */
        static associate({ ProductVariant, Attachment }) {
            // this.belongsToMany(Product, {
            //     foreignKey: "product_package_id",
            //     through: "product_package_product",
            //     as: "products",
            // });
            this.belongsToMany(ProductVariant, {
                foreignKey: 'product_package_id',
                through: 'product_package_product_variant',
                as: 'products',
            });
            this.belongsToMany(Attachment, {
                foreignKey: 'product_package_id',
                through: 'product_package_attachment',
                as: 'attachments',
            });
        }
    }
    ProductPackage.init(
        {
            title: DataTypes.STRING,
            code: DataTypes.STRING,
            price: DataTypes.DECIMAL,
            sequence: DataTypes.INTEGER,
            package_start_date: DataTypes.DATE,
            package_end_date: DataTypes.DATE,
            status: DataTypes.STRING,
            in_stock_label: DataTypes.STRING,
            description: DataTypes.STRING,
            external_link: DataTypes.STRING,
            external_link_btn: DataTypes.STRING,
            barcode: DataTypes.STRING,
            featured: DataTypes.STRING,
            // rating_id: DataTypes.STRING,
            refundable: DataTypes.BOOLEAN,
            // company_id: DataTypes.STRING,
            discount_amount: DataTypes.DECIMAL,
            discount_type: DataTypes.STRING,
            discount_percentage: DataTypes.DECIMAL,
            // offers_id: DataTypes.STRING,
            num_of_sale: DataTypes.INTEGER,
            stock: DataTypes.INTEGER,
            minimum_order_quantity: DataTypes.INTEGER,
            maximum_order_quantity: DataTypes.INTEGER,
            height: DataTypes.INTEGER,
            width: DataTypes.INTEGER,
            length: DataTypes.INTEGER,
            max_weight: DataTypes.STRING,
            package_carrier_type: DataTypes.STRING,
            shipper_package_code: DataTypes.STRING,
            video_link: DataTypes.STRING,
            meta_title: DataTypes.STRING,
            meta_description: DataTypes.STRING,
            meta_image: DataTypes.STRING,
            // media_id: DataTypes.STRING,
            slug: DataTypes.STRING,
        },
        {
            sequelize,
            paranoid: true, // for soft-delete
            createdAt: false,
            updatedAt: false,
            deletedAt: 'deleted_at',
            tableName: 'product_packages',
            modelName: 'ProductPackage',
            timestamps: true
        }
    );
    return ProductPackage;
};
