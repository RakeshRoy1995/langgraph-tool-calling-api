'use strict';
const redisClient = require('../../../../config/redis.config');
// const idredisClient = require('../../../../config/ioredis.config');

const RedisService = {
    /**
     * Get data from redis key
     * @param {*} redisKey 
     * @returns {Promise.<Object|String>}
     */

    get: async (redisKey) => {
        const data = await redisClient.get(redisKey);
        return JSON.parse(data);
    },

    getAllKeys: async (pattern) => {
        return await redisClient.keys(pattern);
    },
    ttl: async (redisKey) => {
        try {
            return await redisClient.ttl(redisKey);
        } catch (error) {
            throw new Error('Error in getting ttl');
        }
    },
    memoryUsage: async (redisKey) => {
        try {
            const type = await redisClient.type(redisKey);
            if (type === 'string') {
                return await redisClient.memoryUsage(redisKey);
            } else if (type === 'ReJSON-RL') {
                return await redisClient.sendCommand([
                    'JSON.DEBUG',
                    'MEMORY',
                    redisKey,
                ]);
            } else {
                return 'No Memory Usage';
            }

        } catch (error) {
            throw new Error('Error in getting memory usage');
        }
    },
    /**
     * Set data in redis key
     * @param {*} redisKey 
     * @param {*} data 
     * @returns {Promise.<Boolean>}
     */
    set: async (redisKey, data) => {
        return await redisClient.set(redisKey, JSON.stringify(data));
    },

    /**
     * Delete data from redis key
     * @param {*} redisKey 
     * @returns {Promise.<Boolean>}
     */
    del: async (redisKey) => {
        try {
            return await redisClient.del(redisKey);
        } catch (error) {
            throw new Error(error);
        }
    },
    setJson: async (redisKey, data, ttlInSeconds = 43200) => {
        try {
            await redisClient.json.set(redisKey, '$', data);
            // console.log(`Setting TTL for key: ${redisKey}, TTL: ${ttlInSeconds}`);
            await RedisService.setTtl(redisKey, ttlInSeconds);
        } catch (error) {
            console.log(error);
            throw new Error(error);
        }
    },

    setTtl: async (redisKey, ttlInSeconds = 43200) => {
        try {
            const ttl = parseInt(ttlInSeconds, 10);

            if (isNaN(ttl) || ttl <= 0) {
                throw new Error(`Invalid TTL value: ${ttlInSeconds}`);
            }
            await redisClient.expire(redisKey, ttl);
        } catch (error) {
            console.error('TTL Set Error:', error);
            throw new Error(error);
        }
    },
    getJson: async (redisKey, path = '$') => {
        try {
            return await redisClient.json.get(redisKey, { path });
        } catch (error) {
            throw new Error(error);
        }
    },
    updateJson: async (redisKey, path, data) => {
        try {
            await redisClient.json.set(redisKey, path, data);
        } catch (error) {
            throw new Error(error);
        }
    },

    setWithTtl: async (redisKey, data, ttlInSeconds) => {
        const ttl = parseInt(ttlInSeconds, 10);
        await redisClient.set(redisKey, JSON.stringify(data), { EX: ttl });
    },

    mGet: async (keys) => {
        if (!keys || keys.length === 0) return [];
        const values = await redisClient.mGet(keys);
        return values.map((v) => {
            if (v == null) return null;
            try { return JSON.parse(v); } catch { return null; }
        });
    },

    mSetWithTtl: async (entries, ttlInSeconds) => {
        const pairs = Object.entries(entries);
        if (pairs.length === 0) return;
        const ttl = parseInt(ttlInSeconds, 10);
        const multi = redisClient.multi();
        for (const [key, value] of pairs) {
            multi.set(key, JSON.stringify(value), { EX: ttl });
        }
        await multi.exec();
    },

};

module.exports = RedisService;