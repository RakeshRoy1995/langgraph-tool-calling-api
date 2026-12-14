const IORedis = require('ioredis');

const ioRedisConnection = new IORedis({
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
    password: process.env.REDIS_PASSWORD,
    maxRetriesPerRequest: null,
});

(async () => {
    ioRedisConnection.on('error', async (err) => {
        console.error('❌ IO Redis is not connected', err);
    });

    ioRedisConnection.on('ready', () => console.log('✅ IO Redis is connected'));
})();
module.exports = ioRedisConnection;