'use strict';

// =====================================================================================
// Response-cache middleware. See documentation/REDIS_RESPONSE_CACHE_PLAN.md (§3, §4).
//
// Placed BEFORE the context middleware (website/location) so a HIT skips the DB entirely,
// including the per-request website lookup. Only HTTP 200 GET responses are cached.
// All Redis ops are fail-open (cache.service.js), so the cache can never 5xx a request.
//
//   responseCache(version) -> express middleware
// =====================================================================================

const cacheConfig = require('../../../config/cache.config');
const CacheService = require('./cache.service');

// =====================================================================================
// HARDCODED NEVER-CACHE LIST. Not env-driven, and deliberately so.
//
// Stock quantities must always be real-time. These paths must never be served from
// Redis, never be written to Redis, and must not be cacheable by any intermediary.
// Do NOT move this to cache.config.js and do NOT make it configurable -- an env change
// must not be able to reintroduce stale stock.
// See documentation/PDP_VARIANT_STOCK_SPLIT_PLAN.md (§6).
// =====================================================================================
const NEVER_CACHE = [
    /^\/products\/[^/]+\/variants\/?$/,   // GET /v2/products/:slug/variants
];

// Mount-relative path, normalized the same way CacheService.buildKey does (v1 is mounted
// at both '/' and '/v1', so a leading version segment is stripped).
const normalizedPath = (req) =>
    (req.path || req.url.split('?')[0] || '/').replace(/^\/v[12](?=\/|$)/, '') || '/';

const isNeverCacheable = (req) => NEVER_CACHE.some((re) => re.test(normalizedPath(req)));

const isCacheable = (req) => {
    if (!cacheConfig.enabled) return false;
    if (req.method !== 'GET') return false;
    const p = req.path || '';
    if (cacheConfig.excludePaths.some((frag) => frag && p.includes(frag))) return false;
    return true;
};

const responseCache = (version) => {
    return async (req, res, next) => {
        // MUST be first: ahead of isCacheable() so cacheConfig.enabled / excludePaths can
        // never reach it, and ahead of the __responseCacheHandled guard below so the v1
        // dual-mount replay cannot route around it.
        if (isNeverCacheable(req)) {
            // Belt and braces: also stop CDNs, proxies and the Next.js fetch cache.
            if (!res.headersSent) {
                res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
                res.setHeader('Pragma', 'no-cache');
                res.setHeader('X-Cache', 'BYPASS-NEVER');
            }
            return next();
        }

        if (!isCacheable(req)) return next();

        // v1 is mounted at both '/' and '/v1'; a '/v1/*' request traverses the '/' mount
        // first (no route match) and then the '/v1' mount. Process the cache only once per
        // request to avoid a second lock attempt (which would wait on our own lock).
        if (req.__responseCacheHandled) return next();
        req.__responseCacheHandled = true;

        const key = CacheService.buildKey(req, version);

        // Replay the stored response verbatim: same bytes AND same Content-Type, so a HIT
        // is indistinguishable from the live response to the frontend.
        const sendCached = (envelope, label) => {
            if (!res.headersSent) {
                res.setHeader('X-Cache', label);
                if (envelope.ctype) res.setHeader('Content-Type', envelope.ctype);
            }
            return res.status(200).send(envelope.raw);
        };

        const envelope = await CacheService.getEnvelope(key);

        if (envelope) {
            if (Date.now() < envelope.exp) {
                CacheService.metrics.hit += 1;
                return sendCached(envelope, 'HIT');                 // fresh
            }
            // Stale within grace -> single-flight refresh (one rebuild fleet-wide).
            const won = await CacheService.acquireLock(key);
            if (!won) {
                CacheService.metrics.stale += 1;
                return sendCached(envelope, 'STALE');               // serve stale while another refreshes
            }
            // won -> fall through and rebuild (overwrite)
        } else {
            // Hard miss.
            const won = await CacheService.acquireLock(key);
            if (!won) {
                const waited = await CacheService.waitForEnvelope(key); // wait for the winner
                if (waited) {
                    CacheService.metrics.hit += 1;
                    return sendCached(waited, 'HIT');
                }
                // Timed out waiting -> serve from DB without owning the lock (no store/release).
                CacheService.metrics.miss += 1;
                if (!res.headersSent) res.setHeader('X-Cache', 'MISS');
                return next();
            }
            // won -> fall through and build
        }

        // ---- Rebuild path: we own the single-flight lock ----
        CacheService.metrics.miss += 1;
        if (!res.headersSent) res.setHeader('X-Cache', 'MISS');

        let released = false;
        const releaseOnce = () => {
            if (released) return;
            released = true;
            CacheService.releaseLock(key); // fire-and-forget, fail-open
        };

        const originalSend = res.send.bind(res);
        res.send = (body) => {
            try {
                // Express turns res.send(object) into res.json() -> res.send(string), so we
                // capture only the FINAL serialized string and its Content-Type. Storing the
                // exact bytes + header makes a HIT byte- and header-identical to the live
                // response (frontend can't tell the difference).
                if (res.statusCode === 200 && typeof body === 'string') {
                    const ctype = res.getHeader('Content-Type') || 'application/json; charset=utf-8';
                    CacheService.setEnvelope(key, body, ctype); // fire-and-forget; doesn't block the response
                }
            } catch (e) {
                // Caching must never break the response.
            }
            return originalSend(body);
        };

        // Backstop: release the lock even if the response ends without res.send
        // (e.g. an error path that uses res.end). Idempotent via releaseOnce.
        res.on('finish', releaseOnce);
        res.on('close', releaseOnce);

        return next();
    };
};

module.exports = responseCache;
