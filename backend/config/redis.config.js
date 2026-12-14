const redis = require('redis');

let redisClient;
if (process.env.NODE_ENV === 'development') {
    // redisClient = redis.createClient();
    redisClient = redis.createClient({
        url: `redis://${process.env.REDIS_USERNAME}:${process.env.REDIS_PASSWORD}@${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`
    });
} else {
    redisClient = redis.createClient({
        url: `redis://${process.env.REDIS_USERNAME}:${process.env.REDIS_PASSWORD}@${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`
    });
}

(async () => {
    redisClient.on('error', async (err) => {
        console.error('Redis Not Connected', err);
        if (process.env.NODE_ENV !== 'production') {
            await redisClient.disconnect();
        }
    });

    redisClient.on('ready', () => console.log('Redis is Connected'));

    await redisClient.connect();
})();

module.exports = redisClient;