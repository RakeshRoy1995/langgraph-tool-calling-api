const db = require('../../models');

const languageRepository = {
    // Read-only lookup: runs in autocommit, no explicit transaction needed.
    getByCode: async (where = {}) => {
        return db.Language.findOne({ where });
    }
};

languageRepository.name = 'languageRepository';
module.exports = languageRepository;