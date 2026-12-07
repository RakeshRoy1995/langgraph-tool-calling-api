const { sequelize } = require("../db");

const Product = require("./product")(sequelize);
const ProductVariant = require("./productVariant")(sequelize);

Product.hasMany(ProductVariant, { as: "variants", foreignKey: "product_id" });
ProductVariant.belongsTo(Product, { as: "product", foreignKey: "product_id" });

module.exports = { sequelize, Product, ProductVariant };
