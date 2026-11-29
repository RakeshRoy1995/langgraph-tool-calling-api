const { DataTypes } = require("sequelize");

// Maps the existing public.products table. The schema is owned by the main
// commerce app, so never call sync() on this model.
module.exports = (sequelize) =>
  sequelize.define(
    "Product",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      product_type: {
        type: DataTypes.ENUM("sales", "purchase", "sales_and_purchase"),
        allowNull: false,
        defaultValue: "sales_and_purchase",
      },
      title: { type: DataTypes.STRING, allowNull: false },
      description: DataTypes.TEXT,
      details: DataTypes.TEXT,
      purchase_description: DataTypes.TEXT,
      product_code: DataTypes.STRING,
      variant_type: {
        type: DataTypes.ENUM("goods", "service", "gift_card", "poly", "ecom_carton"),
        allowNull: false,
        defaultValue: "goods",
      },
      sequence: { type: DataTypes.INTEGER, defaultValue: 1 },
      brand_id: DataTypes.INTEGER,
      unit_id: DataTypes.INTEGER,
      style_color_id: DataTypes.INTEGER,
      slug: { type: DataTypes.STRING, allowNull: false, unique: true },
      video_link: DataTypes.TEXT,
      external_link: DataTypes.TEXT,
      external_link_btn: DataTypes.STRING,
      meta_title: DataTypes.STRING,
      meta_tags: DataTypes.STRING,
      meta_description: DataTypes.TEXT,
      is_free: DataTypes.BOOLEAN,
      is_addon: DataTypes.BOOLEAN,
      min_price: { type: DataTypes.DOUBLE, defaultValue: 0 },
      max_price: { type: DataTypes.DOUBLE, defaultValue: 0 },
      is_cod: { type: DataTypes.BOOLEAN, defaultValue: false },
      is_refundable: { type: DataTypes.BOOLEAN, defaultValue: false },
      is_featured: DataTypes.BOOLEAN,
      loyalty_status: { type: DataTypes.BOOLEAN, defaultValue: false },
      inventory_category_id: DataTypes.INTEGER,
      // varchar in the database (values: active, inactive, archive)
      status: { type: DataTypes.STRING, defaultValue: "active" },
      is_dropship: { type: DataTypes.BOOLEAN, defaultValue: false },
      promotion_id: DataTypes.INTEGER,
      weight: { type: DataTypes.DOUBLE, defaultValue: 0 },
      allow_partial_payment: { type: DataTypes.BOOLEAN, defaultValue: false },
      discount_amount: { type: DataTypes.DOUBLE, defaultValue: 0 },
      size_guide: DataTypes.ENUM(
        "mens_thobe", "mens_kabli", "mens_panjabi", "kids_panjabi", "mens_shirt",
        "t_shirt_and_polos", "mens_trousers", "mens_chinos", "mens_jeans",
        "joggers_and_l_chino", "mens_jackets_and_outerwear", "mens_waistcoat",
        "mens_boxer", "sandals", "shoes", "sneakers", "ring", "sherwani",
      ),
      style_fit_id: DataTypes.INTEGER,
      is_accessories: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      vat_applicable_for: {
        type: DataTypes.ENUM("website", "pos", "all", "none"),
        allowNull: false,
        defaultValue: "all",
      },
      short_description: DataTypes.TEXT,
      condition: {
        type: DataTypes.ENUM("new", "old"),
        allowNull: false,
        defaultValue: "new",
      },
      google_product_category_id: DataTypes.INTEGER,
      facebook_product_category_id: DataTypes.INTEGER,
      gender: DataTypes.ENUM("male", "female"),
      age_group: DataTypes.ENUM("adult", "child"),
      // varchar in the database (values: list, single, dropdown)
      variant_options: { type: DataTypes.STRING, defaultValue: "list" },
    },
    {
      tableName: "products",
      underscored: true,
      timestamps: true,
      paranoid: true, // soft deletes via deleted_at; queries skip deleted rows
    },
  );
