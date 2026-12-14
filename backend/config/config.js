require('dotenv').config('../../.env');
const env = process.env;

// PostgreSQL application_name — identifies this service (and the PM2 cluster worker) in
// pg_stat_activity, so per-replica connection load can be attributed to each instance.
// PM2 cluster mode sets NODE_APP_INSTANCE (0,1,2,...) per worker; append it when present.
const appName = env.NODE_APP_INSTANCE !== undefined
    ? `${env.DB_APP_NAME || 'product-service'}#${env.NODE_APP_INSTANCE}`
    : (env.DB_APP_NAME || 'product-service');

module.exports = {
    development: {
        dialect: env.DB_DIALECT,
        host: env.DB_HOST,
        port: env.DB_PORT,
        username: env.DB_USER,
        password: env.DB_PASSWORD,
        database: env.DB_DATABASE,
        logging: false,
        dialectOptions: {
            application_name: appName
        },
        define: {
            underscored: true
        },
        pool: {
            max: Number(env.DB_POOL_MAX) || 20,
            min: Number(env.DB_POOL_MIN) || 5,
            acquire: Number(env.DB_POOL_ACQUIRE) || 10000,
            idle: Number(env.DB_POOL_IDLE) || 10000,
            // Native global maxUses is used only when jitter is OFF. When DB_POOL_RECYCLE_JITTER > 0
            // the per-connection (jittered) count is enforced in src/app/models/index.js instead,
            // so native maxUses is disabled here to avoid an un-jittered global trigger.
            maxUses: Number(env.DB_POOL_RECYCLE_JITTER) > 0 ? 0 : (Number(env.DB_POOL_MAX_USES) || 0)
        }
    },
    staging: {
        dialect: env.DB_DIALECT,
        host: env.DB_HOST,
        port: env.DB_PORT,
        username: env.DB_USER,
        password: env.DB_PASSWORD,
        database: env.DB_DATABASE,
        logging: false,
        dialectOptions: {
            application_name: appName
        },
        define: {
            underscored: true
        },
        pool: {
            max: Number(env.DB_POOL_MAX) || 20,
            min: Number(env.DB_POOL_MIN) || 5,
            acquire: Number(env.DB_POOL_ACQUIRE) || 10000,
            idle: Number(env.DB_POOL_IDLE) || 10000,
            // Native global maxUses is used only when jitter is OFF. When DB_POOL_RECYCLE_JITTER > 0
            // the per-connection (jittered) count is enforced in src/app/models/index.js instead,
            // so native maxUses is disabled here to avoid an un-jittered global trigger.
            maxUses: Number(env.DB_POOL_RECYCLE_JITTER) > 0 ? 0 : (Number(env.DB_POOL_MAX_USES) || 0)
        }
    },
    production: {
        dialect: env.DB_DIALECT,
        host: env.DB_HOST,
        port: env.DB_PORT,
        username: env.DB_USER,
        password: env.DB_PASSWORD,
        database: env.DB_DATABASE,
        logging: false,
        dialectOptions: {
            application_name: appName
        },
        define: {
            underscored: true
        },
        pool: {
            max: Number(env.DB_POOL_MAX) || 20,
            min: Number(env.DB_POOL_MIN) || 5,
            acquire: Number(env.DB_POOL_ACQUIRE) || 10000,
            idle: Number(env.DB_POOL_IDLE) || 10000,
            // Native global maxUses is used only when jitter is OFF. When DB_POOL_RECYCLE_JITTER > 0
            // the per-connection (jittered) count is enforced in src/app/models/index.js instead,
            // so native maxUses is disabled here to avoid an un-jittered global trigger.
            maxUses: Number(env.DB_POOL_RECYCLE_JITTER) > 0 ? 0 : (Number(env.DB_POOL_MAX_USES) || 0)
        }
    }
}
