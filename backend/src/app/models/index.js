'use strict';

const fs = require('fs');
const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');
const nodeEnv = process.env.NODE_ENV || 'development';
const basename = path.basename(__filename);
const configs = require('../../config/config')[nodeEnv];
const db = {};
let sequelize = new Sequelize(configs);

// --- Connection lifespan management --------------------------------------------------
// Part 1 (query-count recycling): when jitter is OFF this is handled natively by
// sequelize-pool via `pool.maxUses` (from DB_POOL_MAX_USES, see src/config/config.js): once a
// connection has served that many borrows/queries it is closed and a fresh one is opened.
//
// Part 2 (time-based safety net): a connection older than DB_POOL_MAX_LIFETIME_MS is closed on
// its next release and replaced. sequelize-pool has no native max-age, so we stamp each
// connection on open and recycle it at the safe release point (post-query, never mid-query)
// via pool.destroy() — which closes it at the DB and lets the pool replenish toward `min`.
//
// Jitter (DB_POOL_RECYCLE_JITTER, 0..1): randomizes EACH connection's effective count/age
// threshold by ±jitter (e.g. 0.25 => ±25%). This de-synchronizes recycling so connections
// created together (e.g. a PM2-cluster startup burst) don't all reconnect within one DNS-TTL
// window and re-pin to a single Aurora read replica. When jitter > 0 the native global maxUses
// is disabled (in config.js) and the per-connection (jittered) count is enforced here instead.
//
// All knobs default to 0 / OFF, so this is a no-op unless explicitly enabled per env.
const DB_POOL_MAX_USES = Number(process.env.DB_POOL_MAX_USES) || 0;
const DB_POOL_MAX_LIFETIME_MS = Number(process.env.DB_POOL_MAX_LIFETIME_MS) || 0;
let DB_POOL_RECYCLE_JITTER = Number(process.env.DB_POOL_RECYCLE_JITTER) || 0;
if (DB_POOL_RECYCLE_JITTER < 0) DB_POOL_RECYCLE_JITTER = 0;
if (DB_POOL_RECYCLE_JITTER > 1) DB_POOL_RECYCLE_JITTER = 1;
const DB_POOL_LOG_LIFECYCLE = String(process.env.DB_POOL_LOG_LIFECYCLE || '').toLowerCase() === 'true';

// Jitter only matters when there is a base limit to perturb.
const jitterOn = DB_POOL_RECYCLE_JITTER > 0 && (DB_POOL_MAX_USES > 0 || DB_POOL_MAX_LIFETIME_MS > 0);

// Returns base perturbed by ±(base * jitter), at least 1; 0 stays 0 (limit disabled).
const applyJitter = (base) => {
    if (!base) return 0;
    const factor = 1 + (Math.random() * 2 - 1) * DB_POOL_RECYCLE_JITTER;
    return Math.max(1, Math.round(base * factor));
};

if (DB_POOL_MAX_LIFETIME_MS > 0 || jitterOn || DB_POOL_LOG_LIFECYCLE) {
    sequelize.addHook('afterConnect', (connection) => {
        connection._openedAt = Date.now();
        if (jitterOn) {
            // Per-connection randomized thresholds (0 => that limit is disabled).
            connection._uses = 0;
            connection._maxUses = applyJitter(DB_POOL_MAX_USES);
            connection._recycleAt = DB_POOL_MAX_LIFETIME_MS
                ? connection._openedAt + applyJitter(DB_POOL_MAX_LIFETIME_MS)
                : 0;
        }
        if (DB_POOL_LOG_LIFECYCLE) {
            const extra = jitterOn
                ? ` (maxUses=${connection._maxUses || '-'}, recycleInMs=${connection._recycleAt ? connection._recycleAt - connection._openedAt : '-'})`
                : '';
            console.info(`[db-pool] connection opened @ ${new Date().toISOString()}${extra}`);
        }
    });
}

if (DB_POOL_LOG_LIFECYCLE) {
    sequelize.addHook('beforeDisconnect', () => {
        console.info(`[db-pool] connection closing @ ${new Date().toISOString()}`);
    });
}

if (DB_POOL_MAX_LIFETIME_MS > 0 || jitterOn) {
    const wrapReleaseWithRecycle = (pool) => {
        if (!pool || typeof pool.release !== 'function' || typeof pool.destroy !== 'function') {
            return;
        }
        const release = pool.release.bind(pool);
        pool.release = (resource) => {
            if (resource) {
                let recycle = false;
                if (jitterOn) {
                    // Enforce per-connection jittered count and/or age (native maxUses is off).
                    resource._uses = (resource._uses || 0) + 1;
                    if (resource._maxUses && resource._uses >= resource._maxUses) recycle = true;
                    if (resource._recycleAt && Date.now() >= resource._recycleAt) recycle = true;
                } else if (resource._openedAt && DB_POOL_MAX_LIFETIME_MS > 0 &&
                    Date.now() - resource._openedAt > DB_POOL_MAX_LIFETIME_MS) {
                    recycle = true;
                }
                if (recycle) {
                    // Close at the DB instead of returning to idle; pool replenishes a fresh one.
                    return pool.destroy(resource);
                }
            }
            return release(resource);
        };
    };

    const rootPool = sequelize.connectionManager.pool;
    if (rootPool && (rootPool.read || rootPool.write)) {
        // read/write replication: wrap each underlying pool
        wrapReleaseWithRecycle(rootPool.read);
        wrapReleaseWithRecycle(rootPool.write);
    } else {
        wrapReleaseWithRecycle(rootPool);
    }
}
// -------------------------------------------------------------------------------------

fs.readdirSync(__dirname)
    .filter(file => {
        return (file.indexOf('.') !== 0) && (file !== basename) && (file.slice(-3) === '.js')
    })
    .forEach(file => {
        const modelName = file.split('.')[0];
        const model = require(path.join(__dirname, file))(sequelize, DataTypes, modelName)
        db[model.name] = model;
    });

Object.keys(db).forEach(modelName => {
    if (db[modelName].associate) {
        db[modelName].associate(db);
    }
});

sequelize
    .authenticate()
    .then(() => {
        console.log(`${sequelize.config.database} DB Connected Successfully on host: ${sequelize.config.host} and port: ${sequelize.config.port}.`);
    })
    .catch((error) => {
        console.error(`Unable to connect the DB : ${error}`);
    });


db.sequelize = sequelize;
db.Sequelize = Sequelize;
module.exports = db;