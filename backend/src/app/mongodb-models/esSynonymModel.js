const mongoose = require('mongoose');

const DataSchema = new mongoose.Schema(
    {
        canonical: {
            type: String,
            required: true,
        },
        synonym: {
            type: String,
            required: true,
        },
        lang_id: {
            type: Number,
            required: true
        }
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

const EsSynonymModel = mongoose.model('es_synonyms', DataSchema);

module.exports = EsSynonymModel;