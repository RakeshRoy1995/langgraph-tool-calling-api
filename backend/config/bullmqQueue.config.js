const { Queue } = require('bullmq');
const ioRedisConnection = require('./ioredis.config'); // Correctly import DateTime from luxon
const generalQueueName = process.env.GENERAL_QUEUE_NAME || 'general-queue';
const productPromotionQueueName = process.env.PRODUCT_PROMOTION_QUEUE_NAME || 'product-promotion-queue';
const activityLogQueueName = process.env.ACTIVITY_LOG_QUEUE_NAME || 'activity-log-queue';
const productIdQueueName = process.env.PRODUCT_ID_QUEUE_NAME || 'product-id-queue';
const productDocQueueName = process.env.PRODUCT_DOC_QUEUE_NAME || 'product-doc-queue';
const mongoDBQueueName = process.env.MONGO_DB_QUEUE_NAME || 'mongo-db-queue';

// Queue for general tasks
const generalQueue = new Queue(generalQueueName, {
    connection: ioRedisConnection
});

// Queue for product promotion tasks
const productPromotionQueue = new Queue(productPromotionQueueName, {
    connection: ioRedisConnection
});

// Queue for asynchronous activity-log writes. Producers push one job per log row;
// the worker batches and persists via bulkCreate. See
// documentation/activity-log-async-queue-plan.md for the full design.
const activityLogQueue = new Queue(activityLogQueueName, {
    connection: ioRedisConnection,
    defaultJobOptions: {
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 5000 },
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 },
    },
});

// Queue for products elasticsearch indexing
const productIdQueue = new Queue(productIdQueueName, {
    connection: ioRedisConnection,
    defaultJobOptions: {
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 500 },
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 },
    },
})

const productDocQueue = new Queue(productDocQueueName, {
    connection: ioRedisConnection,
    defaultJobOptions: {
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 500 },
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 },
    },
})

const mongoDBQueue = new Queue(mongoDBQueueName, {
    connection: ioRedisConnection,
    defaultJobOptions: {
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 500 },
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 },
    },
})

module.exports = {
    generalQueue,
    generalQueueName,
    productPromotionQueue,
    productPromotionQueueName,
    activityLogQueue,
    activityLogQueueName,
    productIdQueue,
    productIdQueueName,
    productDocQueue,
    productDocQueueName,
    mongoDBQueue,
    mongoDBQueueName,
};