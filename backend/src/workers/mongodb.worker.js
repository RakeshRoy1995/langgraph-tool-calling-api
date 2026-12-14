/* eslint-disable quotes */
const { Worker } = require('bullmq');
const ioRedisConnection = require('../config/ioredis.config');
const { mongoDBQueueName } = require('../config/bullmqQueue.config');
const EsSearchLogModel = require('../app/mongodb-models/esSearchLogModel');
const EsKeywordStatsModel = require('../app/mongodb-models/esKeywordStatsModel');
// const { DELETE_PRODUCT_DOCUMENT, SYNC_PRODUCT_DOCUMENT } = require('../app/constant/commerce/es.constant');

const mongoDBworker = new Worker(
    mongoDBQueueName,
    async (job) => {
        // console.log("🚀 > mongodb.worker.js:13 > job:", job.data);
        const { q, customer } = job.data;

        const searchLog = await EsSearchLogModel.create({
            keyword: q,
            customer_id: customer?.id || null,
            website_id: customer?.website_id || null,
        })
        // console.log("🚀 > mongodb.worker.js:20 > searchLog:", searchLog);
        const keywordStats = await EsKeywordStatsModel.updateOne(
            { keyword: q },
            { $inc: { search_count: 1 } },
            { upsert: true }
        )
        // console.log("🚀 > mongodb.worker.js:26 > keywordStats:", keywordStats);
    },
    { connection: ioRedisConnection }
)

mongoDBworker.on('completed', (job) => {
    console.log(`mongoDBworker Job ${job.id} completed`);
});

mongoDBworker.on('failed', (job, err) => {
    console.error(`mongoDBworker Job ${job?.id} failed`, err);
});
