'use strict';

// =====================================================================================
// Redis response-cache configuration. See documentation/REDIS_RESPONSE_CACHE_PLAN.md.
// Every knob defaults to a safe no-op (CACHE_ENABLED=false) so merging changes nothing
// until explicitly enabled per environment. All values are env-tunable without a deploy.
// =====================================================================================

const env = process.env;

const toInt = (v, def) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n >= 0 ? n : def;
};

const cacheConfig = {
    // Master switch. When false the middleware is a transparent pass-through.
    enabled: String(env.CACHE_ENABLED || '').toLowerCase() === 'true',

    // Freshness window ("1 minute") and stale-while-revalidate grace.
    ttlSeconds: toInt(env.CACHE_TTL_SECONDS, 60),
    staleGraceSeconds: toInt(env.CACHE_STALE_GRACE_SECONDS, 30),

    // Key prefix so all entries are namespaced and SCAN-purgeable per tenant later.
    namespace: env.CACHE_NAMESPACE || 'pcache',

    // Single-flight lock: auto-expiry (crash-safe), how long a loser waits for the
    // winner before falling through to DB, and the poll interval while waiting.
    lockTtlMs: toInt(env.CACHE_LOCK_TTL_MS, 5000),
    lockWaitMs: toInt(env.CACHE_LOCK_WAIT_MS, 750),
    lockPollMs: toInt(env.CACHE_LOCK_POLL_MS, 50) || 50,

    // Comma-separated path fragments that must never be cached (escape hatch for any
    // endpoint that ever becomes user-specific).
    excludePaths: String(env.CACHE_EXCLUDE_PATHS || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),

    // 'open'  => on Redis error, bypass cache and serve from DB (decided default).
    // 'closed'=> on Redis error, surface the failure (future option, not wired to 5xx yet).
    failMode: (env.CACHE_FAIL_MODE || 'open').toLowerCase() === 'closed' ? 'closed' : 'open',

    // Headers that change the response body and therefore must segregate the key.
    // (Mirrors v2 website.middleware + v1 location.middleware variation inputs.)
    varyHeaders: ['appcode', 'appid', 'currencycode', 'accept-language', 'x-country-code'],

    // Physical Redis lifetime = freshness + grace.
    get physicalTtlSeconds() {
        return this.ttlSeconds + this.staleGraceSeconds;
    },
};

module.exports = cacheConfig;
