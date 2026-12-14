'use strict';

// =====================================================================================
// Fail-open low-level cache for the response-cache middleware.
// See documentation/REDIS_RESPONSE_CACHE_PLAN.md (§4, §5).
//
// EVERY method is fail-open: any Redis error is logged + metered and resolved to a
// neutral value (null / false) so the caller falls through to the DB. This module never
// throws. Shared state (values + single-flight locks) lives in Redis, so it is correct
// across all PM2 cluster workers/hosts.
// =====================================================================================

const crypto = require('crypto');
const redisClient = require('../../../config/redis.config');
const cacheConfig = require('../../../config/cache.config');

// Per-process counters (tag with NODE_APP_INSTANCE when reading across the cluster).
const metrics = { hit: 0, stale: 0, miss: 0, bypass: 0, lock_wait_timeout: 0, store: 0 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const onError = (op, err) => {
    metrics.bypass += 1;
    // Loud but non-fatal: a Redis problem must be visible in logs/dashboards (§5) even
    // though we fail open. Keep it a single line so it can be alerted on by rate.
    console.error(`[cache.bypass] op=${op} worker=${process.env.NODE_APP_INSTANCE ?? '-'} err=${err && err.message}`);
};

const CacheService = {
    metrics,

    /**
     * Build a segregated key for a request. Deterministic across param order; includes
     * the vary-headers so tenants/locales/countries never cross-serve.
     * @returns {string}
     */
    buildKey: (req, version) => {
        // Mount-relative path. v1 is mounted at both '/' and '/v1'; on the '/' mount a
        // '/v1/products' request still carries the '/v1' prefix, so strip a leading
        // version segment to keep one key per logical route across both mounts.
        const rawPath = req.path || req.url.split('?')[0] || '/';
        const path = rawPath.replace(/^\/v[12](?=\/|$)/, '') || '/';

        // Normalize query: drop empty, sort keys, stable-serialize arrays.
        const q = req.query || {};
        const normalizedQuery = Object.keys(q)
            .filter((k) => q[k] !== undefined && q[k] !== '')
            .sort()
            .map((k) => {
                const v = Array.isArray(q[k]) ? q[k].slice().sort().join(',') : q[k];
                return `${k}=${v}`;
            })
            .join('&');

        // Normalize vary-headers, mirroring the context middleware.
        const h = req.headers || {};
        const appcode = (h.appcode || '').toString().trim().toLowerCase();
        const appid = (h.appid || '').toString().trim();
        const currencycode = (h.currencycode || '').toString().trim().toUpperCase();
        const lang = (h['accept-language'] || '').toString().split('-')[0].trim().toLowerCase();
        const country = (h['x-country-code'] || '').toString().trim().toUpperCase();

        const canonical = [
            version,
            req.method,
            path,
            normalizedQuery,
            appcode,
            appid,
            currencycode,
            lang,
            country,
        ].join('\n');

        const hash = crypto.createHash('sha1').update(canonical).digest('hex');
        return `${cacheConfig.namespace}:${version}:${appcode || 'anon'}:${hash}`;
    },

    /**
     * Read the stored envelope. Returns { body, exp } or null on miss/error.
     */
    getEnvelope: async (key) => {
        try {
            const raw = await redisClient.get(key);
            if (!raw) return null;
            return JSON.parse(raw);
        } catch (err) {
            onError('get', err);
            return null;
        }
    },

    /**
     * Store the EXACT serialized response bytes + Content-Type so a HIT replays the
     * response verbatim (byte- and header-identical to the live one). Logical freshness
     * `exp`, physical TTL = ttl + grace.
     */
    setEnvelope: async (key, raw, ctype) => {
        try {
            const now = Date.now();
            const envelope = { raw, ctype, exp: now + cacheConfig.ttlSeconds * 1000 };
            await redisClient.set(key, JSON.stringify(envelope), {
                PX: cacheConfig.physicalTtlSeconds * 1000,
            });
            metrics.store += 1;
            return true;
        } catch (err) {
            onError('set', err);
            return false;
        }
    },

    /**
     * Try to acquire the single-flight lock for a key. Redis SET NX PX => cluster-wide.
     * Returns true if this caller won the right to rebuild.
     */
    acquireLock: async (key) => {
        try {
            const res = await redisClient.set(`${key}:lock`, '1', {
                NX: true,
                PX: cacheConfig.lockTtlMs,
            });
            return res === 'OK';
        } catch (err) {
            onError('lock', err);
            return false; // fail-open: treat as "couldn't lock" -> caller will wait/bypass
        }
    },

    releaseLock: async (key) => {
        try {
            await redisClient.del(`${key}:lock`);
        } catch (err) {
            onError('unlock', err);
        }
    },

    /**
     * Wait (poll) up to lockWaitMs for another worker to populate the key. Returns the
     * envelope if it appears, else null (caller then falls through to DB).
     */
    waitForEnvelope: async (key) => {
        const deadline = Date.now() + cacheConfig.lockWaitMs;
        while (Date.now() < deadline) {
            await sleep(cacheConfig.lockPollMs);
            const env = await CacheService.getEnvelope(key);
            if (env) return env;
        }
        metrics.lock_wait_timeout += 1;
        return null;
    },
};

module.exports = CacheService;
