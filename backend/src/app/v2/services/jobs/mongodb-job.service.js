/* eslint-disable quotes */
const {
    mongoDBQueue,
} = require("../../../../config/bullmqQueue.config");

const mongodbQueueService = {
    addMongodbJob: async (q, customer) => {
        await mongoDBQueue.add("MongoDB", { q, customer });
    },
};

module.exports = mongodbQueueService;
