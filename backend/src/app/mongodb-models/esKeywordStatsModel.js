const mongoose = require('mongoose');

const DataSchema = new mongoose.Schema(
    {
        keyword: {
            type: String,
            required: true,
        },
        search_count: {
            type: Number,
            autoIncrement: true,
            default: 1
        }
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

const EsKeywordStatsModel = mongoose.model('es_keyword_stats', DataSchema);

module.exports = EsKeywordStatsModel;