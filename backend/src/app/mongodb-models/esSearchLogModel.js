const mongoose = require('mongoose');

const DataSchema = new mongoose.Schema(
    {
        customer_id: {
            type: Number,
            required: false,
            default: null
        },
        website_id: {
            type: Number,
            required: false,
            default: null
        },
        keyword: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

const EsSearchLogModel = mongoose.model('es_search_logs', DataSchema);

module.exports = EsSearchLogModel;