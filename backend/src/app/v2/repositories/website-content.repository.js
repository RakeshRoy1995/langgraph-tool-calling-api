const db = require('../../models');

const WebsiteContentRepository = {
    // Read-only lookup: runs in autocommit, no explicit transaction needed.
    getAll: async (lang = 'en', where = {}) => {
        const result = await db.WebsiteContent.findAll({
            where,
            include: [
                {
                    model: db.WebsiteContentI18n,
                    as: 'i18n',
                    required: false,
                    where: {language_code: lang},
                    attributes: [],
                },
            ],
            attributes: [
                'id',
                'content_key',
                [
                    db.sequelize.fn(
                        'COALESCE',
                        db.sequelize.col('i18n.content_value'),
                        db.sequelize.col('WebsiteContent.content_value')
                    ),
                    'content_value',
                ],
            ],
        });
        return result;
    },
};

module.exports = WebsiteContentRepository;
