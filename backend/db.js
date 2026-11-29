const path = require("path");

// Always load backend/.env, whichever folder the server is started from.
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { Sequelize } = require("sequelize");

const requiredVariables = [
  "COMMERCE_DB_USER",
  "COMMERCE_DB_PASSWORD",
  "COMMERCE_DB",
  "COMMERCE_PORT",
];

const missingVariables = requiredVariables.filter(
  (name) => !process.env[name],
);

if (missingVariables.length > 0) {
  console.error(`Missing required environment variables: ${missingVariables.join(", ")}`);
  process.exit(1);
}

if (process.env.COMMERCE_DIALECT && process.env.COMMERCE_DIALECT !== "postgres") {
  console.error("COMMERCE_DIALECT must be postgres.");
  process.exit(1);
}

const host = process.env.COMMERCE_READ_HOST || process.env.COMMERCE_HOST;

if (!host) {
  console.error("Set COMMERCE_READ_HOST or COMMERCE_HOST.");
  process.exit(1);
}

const sequelize = new Sequelize(
  process.env.COMMERCE_DB,
  process.env.COMMERCE_DB_USER,
  process.env.COMMERCE_DB_PASSWORD,
  {
    dialect: "postgres",
    host,
    port: Number(process.env.COMMERCE_PORT),
    // Set SQL_LOG=true in .env to print every query Sequelize runs.
    logging: process.env.SQL_LOG === "true" ? console.log : false,
    dialectOptions: {
      ssl: process.env.COMMERCE_SSL === "true"
        ? { rejectUnauthorized: true }
        : undefined,
      connectionTimeoutMillis: 10000,
    },
    pool: { max: 10, idle: 10000, acquire: 15000 },
  },
);

module.exports = { sequelize };
